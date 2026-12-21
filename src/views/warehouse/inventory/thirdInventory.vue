<template>
  <div class="app-container list-page first-inventory-page inv-psi-query">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <div class="ctk-query-top-fields">
          <div
            v-for="t in moreSearchTypes"
            :key="t"
            class="more-search-dynamic-field"
            :class="(t === 'warehouse' || t === 'materialName') ? 'more-search-field--select' : 'more-search-field--text'"
          >
            <template v-if="t === 'warehouse'">
              <div class="query-select-wrapper more-search-select-wrap">
                <SelectWarehouse v-model="queryParams.warehouseId" :excludeWarehouseType="['高值', '设备']" clearable/>
              </div>
            </template>
            <template v-else-if="t === 'materialName'">
              <div class="query-select-wrapper more-search-select-wrap">
                <MaterialAutocomplete v-model="queryParams.materialName"/>
              </div>
            </template>
            <el-input
              v-else
              v-model="queryParams[t]"
              :placeholder="moreSearchPlaceholderFor(t)"
              clearable
              class="more-search-input more-search-input--dynamic"
              @keyup.enter.native="handleQuery"
            />
          </div>
        </div>
        <!-- 仅用于读写「更多检索」本地默认，界面不展示 -->
        <more-search-bar
          ref="moreSearchBar"
          class="ctk-more-search-bar--hidden"
          v-model="moreSearchTypes"
          :options="moreSearchOptions"
          :storage-key="moreSearchStorageKey"
          :default-types="builtInMoreSearchDefaults"
          :auto-load="false"
          :show-picker="false"
          :show-save="false"
          :show-search-actions="false"
          @change="onMoreSearchTypesChange"
        />

        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item label="日期" class="query-item-inline query-item-date-range">
              <el-date-picker
                v-model="queryParams.beginDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="起始日期"
                clearable
                class="query-date-picker query-date-start"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="queryParams.endDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="截止日期"
                clearable
                class="query-date-picker query-date-end"
              />
            </el-form-item>
            <el-form-item prop="billType" class="query-item-inline">
              <el-select v-model="queryParams.billType" placeholder="单据类型"
                         multiple collapse-tags clearable class="more-search-select-wrap">
                <el-option label="入库单" value="101"/>
                <el-option label="出库单" value="201"/>
                <el-option label="退货单" value="301"/>
                <el-option label="退库单" value="401"/>
                <el-option label="调拨单" value="501"/>
                <el-option label="盘点单" value="502"/>
                <el-option label="期初导入" value="701"/>
                <el-option label="报损单" value="801"/>
              </el-select>
            </el-form-item>
            <el-form-item prop="supplierKeyword" class="query-item-inline">
              <el-input
                v-model="queryParams.supplierKeyword"
                placeholder="供应商编码/名称"
                clearable
                class="more-search-input more-search-input--dynamic"
                @keyup.enter.native="handleQuery"
              />
            </el-form-item>
            <div class="ctk-query-actions query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="list-toolbar ctk-list-toolbar">
      <div class="list-toolbar-left">
        <el-button
          type="warning"
          size="small"
          icon="el-icon-download"
          class="spd-btn"
          @click="handleExport"
        >导出</el-button>
      </div>
      <div class="list-toolbar-right">
        <more-search-type-picker
          v-model="moreSearchTypes"
          :options="moreSearchOptions"
          @change="onMoreSearchTypesChange"
        />
        <el-button
          type="success"
          size="small"
          icon="el-icon-check"
          class="spd-btn"
          @click="saveMoreSearchDefaults"
        >保存查询条件</el-button>
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
        <el-tooltip class="item" effect="dark" content="显隐列" placement="top">
          <el-button size="small" circle icon="el-icon-menu" @click="openColumnDialog" />
        </el-tooltip>
      </div>
    </el-row>

    <table-column-setting-dialog
      :visible.sync="columnDialogVisible"
      :ordered-columns="orderedColumns"
      :visible-count="visibleColumnList.length"
      :total-count="columns.length"
      :active-key="columnActiveKey"
      :can-move-up="canMoveColumnUp"
      :can-move-down="canMoveColumnDown"
      @select-row="selectColumnRow"
      @move="moveColumn"
      @set-visible="setColumnVisible"
      @set-sortable="setColumnSortable"
      @set-width="setColumnWidth"
      @set-align="setColumnAlign"
      @save="saveColumnConfig"
      @init="initColumnConfig"
    />

    <div class="table-container" ref="tablePanel">
    <el-table
      ref="invDetailTable"
      class="inv-detail-main-table"
      :key="'inv-psi-table-' + tableColumnEpoch"
      v-loading="loading"
      :data="inventoryList"
      :row-key="getDetailRowKey"
      :row-class-name="invDetailRowClassName"
      :empty-text="inventoryEmptyText"
      @selection-change="handleSelectionChange"
      @row-dblclick="handleDetailRowDblclick"
      :height="tableHeight"
      border
      stripe
    >
      <el-table-column type="selection" width="48" align="center" header-align="center" class-name="inv-select-col col-serial-center"/>
      <template v-for="item in tableColumnItems">
        <el-table-column
          v-if="Number(item.col.key) === 16"
          :key="'tc-' + tableColumnEpoch + '-16'"
          label="序号"
          class-name="inv-index-col col-serial-center"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span class="col-serial-center-text">{{ (Number(queryParams.pageNum) - 1) * Number(queryParams.pageSize) + scope.$index + 1 }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 0"
          :key="'tc-' + tableColumnEpoch + '-0'"
          label="产品编码"
          prop="materialCode"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.materialCode) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 1"
          :key="'tc-' + tableColumnEpoch + '-1'"
          label="产品名称"
          prop="materialName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.materialName) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 2"
          :key="'tc-' + tableColumnEpoch + '-2'"
          label="仓库"
          prop="warehouseName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.warehouseName) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 3"
          :key="'tc-' + tableColumnEpoch + '-3'"
          label="类型"
          prop="billType"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span
              v-if="scope.row.billType != null && scope.row.billType !== ''"
              class="psi-bill-type-tag"
              :class="billTypeToneClass(scope.row.billType)"
            >{{ billTypeLabel(scope.row.billType) }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 4"
          :key="'tc-' + tableColumnEpoch + '-4'"
          label="业务单号"
          prop="billNo"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.billNo) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 5"
          :key="'tc-' + tableColumnEpoch + '-5'"
          label="业务日期"
          prop="billDate"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.billDate">{{ parseTime(scope.row.billDate, '{y}-{m}-{d}') }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 6"
          :key="'tc-' + tableColumnEpoch + '-6'"
          label="规格"
          prop="materialSpeci"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.materialSpeci) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 7"
          :key="'tc-' + tableColumnEpoch + '-7'"
          label="型号"
          prop="materialModel"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.materialModel) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 8"
          :key="'tc-' + tableColumnEpoch + '-8'"
          label="单位"
          prop="unitName"
          label-class-name="col-header-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.unitName) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 9"
          :key="'tc-' + tableColumnEpoch + '-9'"
          label="单价"
          prop="price"
          label-class-name="col-header-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.price != null && scope.row.price !== undefined && scope.row.price !== '' && Number(scope.row.price) !== 0">{{ Number(scope.row.price) | formatPrice }}</span>
            <span v-else-if="scope.row.unitPrice != null && scope.row.unitPrice !== undefined && scope.row.unitPrice !== '' && Number(scope.row.unitPrice) !== 0">{{ Number(scope.row.unitPrice) | formatPrice }}</span>
            <span v-else-if="scope.row.materialAmt != null && scope.row.materialQty != null && Number(scope.row.materialQty) !== 0">
              {{ (Number(scope.row.materialAmt) / Number(scope.row.materialQty)) | formatPrice }}
            </span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 10"
          :key="'tc-' + tableColumnEpoch + '-10'"
          label="数量"
          prop="materialQty"
          label-class-name="col-header-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ formatQtyCell(scope.row.materialQty) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 15"
          :key="'tc-' + tableColumnEpoch + '-15'"
          label="库存数量"
          prop="inventoryQty"
          label-class-name="col-header-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ formatQtyCell(scope.row.inventoryQty) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 11"
          :key="'tc-' + tableColumnEpoch + '-11'"
          label="金额"
          prop="materialAmt"
          label-class-name="col-header-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.materialAmt">{{ scope.row.materialAmt | formatCurrency}}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 12"
          :key="'tc-' + tableColumnEpoch + '-12'"
          label="厂家"
          prop="factoryName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.factoryName) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 13"
          :key="'tc-' + tableColumnEpoch + '-13'"
          label="供应商"
          prop="supplierName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.supplierName) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 14"
          :key="'tc-' + tableColumnEpoch + '-14'"
          label="科室"
          prop="departmentName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.departmentName) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 17"
          :key="'tc-' + tableColumnEpoch + '-17'"
          label="注册证号"
          prop="registerNo"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.registerNo) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 18"
          :key="'tc-' + tableColumnEpoch + '-18'"
          label="注册证号有效期"
          prop="periodDate"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.periodDate">{{ parseTime(scope.row.periodDate, '{y}-{m}-{d}') }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 19"
          :key="'tc-' + tableColumnEpoch + '-19'"
          label="阳光采购平台编码"
          prop="sunshineCode"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.sunshineCode) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 20"
          :key="'tc-' + tableColumnEpoch + '-20'"
          label="医保编码"
          prop="medicalNo"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.medicalNo) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 21"
          :key="'tc-' + tableColumnEpoch + '-21'"
          label="库房分类"
          prop="warehouseCategoryName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.warehouseCategoryName) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 22"
          :key="'tc-' + tableColumnEpoch + '-22'"
          label="财务分类"
          prop="financeCategoryName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.financeCategoryName) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 23"
          :key="'tc-' + tableColumnEpoch + '-23'"
          label="集采"
          prop="isProcure"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span
              class="material-yn-btn"
              :class="isMaterialYesValue(scope.row.isProcure) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ isMaterialYesValue(scope.row.isProcure) ? '是' : '否' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 24"
          :key="'tc-' + tableColumnEpoch + '-24'"
          label="制单人"
          prop="createrName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.createrName) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 25"
          :key="'tc-' + tableColumnEpoch + '-25'"
          label="审核人"
          prop="auditPersonName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ dashText(scope.row.auditPersonName) }}</span>
          </template>
        </el-table-column>
      </template>

    </el-table>
    </div>

    <div class="pagination-wrapper">
      <div class="pagination-summary">
        <span class="summary-label">合计：</span>总数量: <span class="summary-num">{{ totalInfo.totalQty != null ? totalInfo.totalQty : 0 }}</span>，总金额: <span class="summary-num">{{ (totalInfo.totalAmt != null ? totalInfo.totalAmt : 0) | formatCurrency }}</span>，当前页数量: <span class="summary-num">{{ pageTotalQty }}</span>，当前页金额: <span class="summary-num">{{ pageTotalAmtFormatted }}</span>
      </div>
      <div class="pagination-container">
        <pagination
          :total="total"
          :page.sync="queryParams.pageNum"
          :limit.sync="queryParams.pageSize"
          @pagination="getList"
        />
      </div>
    </div>

  </div>
</template>

<script>
import { listPurInventory } from "@/api/warehouse/purInventory";
import { exportWarehousePsiDetailStyledXlsx } from "@/utils/departmentOutSummaryExport";
import SelectMaterial from "@/components/SelectModel/SelectMaterial";
import SelectWarehouse from "@/components/SelectModel/SelectWarehouse";
import WarehouseAutocomplete from "@/components/SelectModel/WarehouseAutocomplete";
import MaterialAutocomplete from "@/components/SelectModel/MaterialAutocomplete";
import RightToolbar from "@/components/RightToolbar";
import TableColumnSettingDialog from "@/components/TableColumnSettingDialog";
import { createTableColumnSettingsMixin } from "@/mixins/tableColumnSettings";
import { listWarehouse } from "@/api/foundation/warehouse";

function createDefaultThirdJxcDetailColumns() {
  return [
    { key: 16, label: "序号", visible: true, width: 48, align: "center", sortable: false },
    { key: 0, label: "产品编码", visible: true, width: 105, align: "left", sortable: true },
    { key: 1, label: "产品名称", visible: true, width: 150, align: "left", sortable: true },
    { key: 2, label: "仓库", visible: true, width: 90, align: "center", sortable: true },
    { key: 3, label: "类型", visible: true, width: 90, align: "center", sortable: false },
    { key: 4, label: "业务单号", visible: true, width: 160, align: "center", sortable: false },
    { key: 5, label: "业务日期", visible: true, width: 110, align: "center", sortable: false },
    { key: 6, label: "规格", visible: true, width: 140, align: "left", sortable: true },
    { key: 7, label: "型号", visible: true, width: 90, align: "center", sortable: true },
    { key: 8, label: "单位", visible: true, width: 56, align: "center", sortable: false },
    { key: 9, label: "单价", visible: true, width: 90, align: "left", sortable: true },
    { key: 10, label: "数量", visible: true, width: 80, align: "center", sortable: false },
    { key: 15, label: "库存数量", visible: true, width: 81, align: "center", sortable: false },
    { key: 11, label: "金额", visible: true, width: 90, align: "left", sortable: true },
    { key: 12, label: "厂家", visible: true, width: 130, align: "center", sortable: false },
    { key: 13, label: "供应商", visible: true, width: 140, align: "center", sortable: false },
    { key: 14, label: "科室", visible: true, width: 140, align: "center", sortable: false },
    { key: 17, label: "注册证号", visible: true, width: 150, align: "center", sortable: false },
    { key: 18, label: "注册证号有效期", visible: true, width: 130, align: "center", sortable: false },
    { key: 19, label: "阳光采购平台编码", visible: true, width: 150, align: "center", sortable: false },
    { key: 20, label: "医保编码", visible: true, width: 160, align: "center", sortable: false },
    { key: 21, label: "库房分类", visible: true, width: 100, align: "center", sortable: false },
    { key: 22, label: "财务分类", visible: true, width: 100, align: "center", sortable: false },
    { key: 23, label: "集采", visible: true, width: 55, align: "center", sortable: false },
    { key: 24, label: "制单人", visible: true, width: 90, align: "center", sortable: false },
    { key: 25, label: "审核人", visible: true, width: 90, align: "center", sortable: false }
  ];
}

export default {
  name: "thirdInventory",
  dicts: ['bill_type'],
  components: {SelectMaterial,SelectWarehouse,WarehouseAutocomplete,MaterialAutocomplete,RightToolbar,TableColumnSettingDialog},
  mixins: [
    createTableColumnSettingsMixin({
      createDefaultColumns: createDefaultThirdJxcDetailColumns,
      configKey: "inventory_third_jxc_detail_columns_v2",
      tableRef: "invDetailTable"
    })
  ],
  data() {
    return {
      loading: true,
      activeName: 'first',
      ids: [],
      single: true,
      multiple: true,
      showSearch: true,
      total: 0,
      inventoryList: [],
      totalInfo: {
        totalAmt: 0,
        totalQty: 0
      },
      title: "",
      open: false,
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        billNo: null,
        materialId: null,
        warehouseId: null,
        materialName: null,
        materialSpeciLike: null,
        materialModelLike: null,
        supplierKeyword: null,
        beginDate: this.getStatDate(),
        endDate: this.getEndDate(),
        billType: null
      },
      form: {},
      rules: {
      },
      moreSearchTypes: [],
      moreSearchOptions: [
        { value: "billNo", label: "单号" },
        { value: "warehouse", label: "仓库" },
        { value: "materialName", label: "耗材" },
        { value: "materialSpeciLike", label: "规格" },
        { value: "materialModelLike", label: "型号" }
      ],
      selectedRowKeys: [],
      tableHeight: 400,
    };
  },
  computed: {
    moreSearchStorageKey() {
      return "spd.warehouse.inventory.third.moreSearchTypes";
    },
    builtInMoreSearchDefaults() {
      return ["billNo", "warehouse", "materialName", "materialSpeciLike", "materialModelLike"];
    },
    pageTotalQty() {
      return (this.inventoryList || []).reduce((s, r) => s + Number(r.materialQty || 0), 0);
    },
    pageTotalAmtFormatted() {
      const amt = (this.inventoryList || []).reduce((s, r) => s + Number(r.materialAmt || 0), 0);
      return this.$options.filters && this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(amt)
        : String(this.formatAmount(amt));
    },
    inventoryEmptyText() {
      return this.loading ? "加载中…" : "暂无数据";
    },
  },
  created() {
    // A2：与到货验收一致，先画查询壳，再延后拉列配置与列表
    this.moreSearchTypes = this.loadMoreSearchDefaults();
    this.onMoreSearchTypesChange();
  },
  mounted() {
    listWarehouse().then((res) => {
      this.restaurants = res.rows;
    });
    this.$nextTick(() => {
      this.updateTableHeight();
      setTimeout(() => this.updateTableHeight(), 80);
      requestAnimationFrame(() => {
        this.loadUserColumnConfig().finally(() => {
          this.getList();
        });
      });
    });
    window.addEventListener('resize', this.updateTableHeight);
  },
  activated() {
    this.$nextTick(() => this.updateTableHeight());
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.updateTableHeight);
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateTableHeight());
    }
  },
  methods: {
    /** 初始化：恢复本账号已保存的列配置；未保存过则回到系统默认列 */
    initColumnConfig() {
      this.columns = createDefaultThirdJxcDetailColumns();
      this.columnOrder = this.columns.map(c => c.key);
      this.columnActiveKey = null;
      const done = () => {
        this.refreshTableColumns();
        if (this.$modal && this.$modal.msgSuccess) {
          this.$modal.msgSuccess("已恢复为当前保存的列配置");
        }
      };
      const pending = this.loadUserColumnConfig();
      if (pending && typeof pending.finally === "function") {
        pending.finally(done);
      } else {
        done();
      }
    },
    billTypeLabel(v) {
      const opts = (this.dict && this.dict.type && this.dict.type.bill_type) || [];
      const hit = opts.find(d => String(d.value) === String(v));
      if (hit && hit.label) return hit.label;
      const fallback = {
        "101": "入库",
        "201": "出库",
        "301": "退货",
        "401": "退库",
        "501": "调拨",
        "502": "盘点",
        "701": "期初导入",
        "801": "报损"
      };
      return fallback[String(v)] || String(v);
    },
    billTypeToneClass(v) {
      const key = String(v);
      const map = {
        "101": "psi-bill-type-tag--in",
        "201": "psi-bill-type-tag--out",
        "301": "psi-bill-type-tag--refund-goods",
        "401": "psi-bill-type-tag--refund-depot",
        "501": "psi-bill-type-tag--transfer",
        "502": "psi-bill-type-tag--stocktake",
        "701": "psi-bill-type-tag--initial",
        "801": "psi-bill-type-tag--scrap"
      };
      return map[key] || "psi-bill-type-tag--other";
    },
    updateTableHeight() {
      this.$nextTick(() => {
        const panel = this.$refs.tablePanel;
        if (!panel) return;
        const h = Math.floor(panel.clientHeight);
        if (h > 120) {
          this.tableHeight = h;
          this.$nextTick(() => {
            if (this.$refs.invDetailTable && this.$refs.invDetailTable.doLayout) {
              this.$refs.invDetailTable.doLayout();
            }
          });
        }
      });
    },
    dashText(v) {
      if (v == null) return "--";
      const s = String(v).trim();
      return s ? s : "--";
    },
    /** 与库存明细/耗材档案一致：集采为「是」（值为 1 或「是」） */
    isMaterialYesValue(val) {
      return val === "1" || val === 1 || val === "是";
    },
    formatQtyCell(v) {
      if (v == null || v === "") return "--";
      const n = Number(v);
      if (!Number.isFinite(n)) return String(v);
      return String(n);
    },
    querySearchAsync(queryString, cb) {
      const res = this.restaurants;
      if(res.length>0) {
        res.forEach(item => {
          item.value = item.name;
        })
      }

      let results = res.filter(item => {
        return item.value.toLowerCase().indexOf(queryString.toLowerCase()) !== -1;
      })
      cb(results);
    },
    getList() {
      this.loading = true;
      const queryParams = this.buildPurInventoryQueryParams();
      listPurInventory(queryParams).then(response => {
        const rows = response.rows || [];
        this.inventoryList = rows.map((item, idx) => {
          const pageBase = ((this.queryParams.pageNum || 1) - 1) * (this.queryParams.pageSize || 10);
          return {
            ...item,
            _rowKey: `${pageBase + idx}_${item.id || ''}_${item.billNo || ''}_${item.materialCode || ''}`
          };
        });
        this.total = response.total;
        this.totalInfo = response.totalInfo || { totalAmt: 0, totalQty: 0, subTotalAmt: 0, subTotalQty: 0 };
        this.selectedRowKeys = [];
        this.ids = [];
        this.loading = false;
        this.$nextTick(() => this.updateTableHeight());
      });
    },
    getStatDate(){
      let myDate = new Date();
      myDate.setDate(myDate.getDate() - 5);
      let year = myDate.getFullYear();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let day = myDate.getDate();
      day = day < 10 ? "0" + day : day;
      return year + "-" + month + "-" + day;
    },
    getEndDate(){
      let myDate = new Date();
      let year = myDate.getFullYear();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let day = myDate.getDate();
      day = day < 10 ? "0" + day : day;
      return year + "-" + month + "-" + day;
    },
    cancel() {
      this.open = false;
      this.reset();
    },
    reset() {
      this.form = {
        id: null,
        qty: null,
        materialId: null,
        warehouseId: null,
        unitPrice: null,
        batchNo: null,
        materialNo: null,
        materialDate: null,
        warehouseDate: null
      };
      this.resetForm("form");
    },
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    resetQuery() {
      this.resetForm("queryForm");
      this.queryParams.warehouseId = null;
      this.queryParams.materialName = null;
      this.queryParams.materialSpeciLike = null;
      this.queryParams.materialModelLike = null;
      this.queryParams.supplierKeyword = null;
      this.queryParams.billNo = null;
      this.queryParams.billType = null;
      this.queryParams.beginDate = this.getStatDate();
      this.queryParams.endDate = this.getEndDate();
      this.moreSearchTypes = this.loadMoreSearchDefaults();
      this.onMoreSearchTypesChange();
      this.handleQuery();
    },
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.id);
      this.single = selection.length !== 1;
      this.multiple = !selection.length;
      this.selectedRowKeys = (selection || []).map(row => this.getDetailRowKey(row));
    },
    getDetailRowKey(row) {
      return (row && row._rowKey) || (row && row.id) || '';
    },
    invDetailRowClassName({ row }) {
      const key = this.getDetailRowKey(row);
      if (key && this.selectedRowKeys.indexOf(key) !== -1) {
        return 'inv-row-selected';
      }
      return '';
    },
    handleDetailRowDblclick(row) {
      const table = this.$refs.invDetailTable;
      if (!table || !row) return;
      const key = this.getDetailRowKey(row);
      const storeSelection = (table.store && table.store.states && table.store.states.selection) || table.selection || [];
      const selected = !!(key && (
        this.selectedRowKeys.indexOf(key) !== -1 ||
        storeSelection.some(r => this.getDetailRowKey(r) === key)
      ));
      table.toggleRowSelection(row, !selected);
    },
    moreSearchPlaceholderFor(t) {
      const map = {
        billNo: "单号",
        materialSpeciLike: "规格(模糊)",
        materialModelLike: "型号(模糊)"
      };
      return map[t] || "请输入";
    },
    loadMoreSearchDefaults() {
      const bar = this.$refs.moreSearchBar;
      if (bar && typeof bar.loadDefaults === "function") {
        return bar.loadDefaults();
      }
      const fallback = this.builtInMoreSearchDefaults.slice();
      try {
        const raw = localStorage.getItem(this.moreSearchStorageKey);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return fallback;
        const allow = new Set(this.moreSearchOptions.map(o => o.value));
        const cleaned = parsed.filter(v => allow.has(v));
        return cleaned.length ? cleaned : fallback;
      } catch (e) {
        return fallback;
      }
    },
    applyMoreSearchToQueryParams(target) {
      const set = new Set(this.moreSearchTypes || []);
      if (!set.has("billNo")) target.billNo = null;
      if (!set.has("warehouse")) target.warehouseId = null;
      if (!set.has("materialName")) target.materialName = null;
      if (!set.has("materialSpeciLike")) target.materialSpeciLike = null;
      if (!set.has("materialModelLike")) target.materialModelLike = null;
    },
    onMoreSearchTypesChange() {
      this.applyMoreSearchToQueryParams(this.queryParams);
    },
    saveMoreSearchDefaults() {
      const bar = this.$refs.moreSearchBar;
      if (bar && typeof bar.saveDefaults === 'function') {
        bar.saveDefaults();
      }
    },
    buildPurInventoryQueryParams() {
      const queryParams = { ...this.queryParams };
      this.applyMoreSearchToQueryParams(queryParams);
      let billTypeStr = null;
      if (Array.isArray(queryParams.billType) && queryParams.billType.length > 0) {
        billTypeStr = queryParams.billType.join(',');
      }
      delete queryParams.billType;
      if (billTypeStr) {
        queryParams.billTypeStr = billTypeStr;
      }
      if (queryParams.endDate && queryParams.endDate.length === 10) {
        queryParams.endDate = queryParams.endDate + ' 23:59:59';
      }
      if (queryParams.beginDate === '') {
        queryParams.beginDate = null;
      }
      if (queryParams.endDate === '') {
        queryParams.endDate = null;
      }
      return queryParams;
    },
    async handleExport() {
      const base = this.buildPurInventoryQueryParams();
      const requestParams = { ...base, pageNum: 1, pageSize: 10000 };
      this.loading = true;
      try {
        const response = await listPurInventory(requestParams);
        const rows = response.rows || [];
        if (!rows.length) {
          this.$message && this.$message.warning('暂无数据可导出');
          return;
        }
        const billOpts = this.dict.type.bill_type || [];
        const resolveBillType = (v) => {
          if (v == null || v === '') return '';
          const hit = billOpts.find((d) => String(d.value) === String(v));
          return hit ? hit.label : String(v);
        };
        const now = new Date();
        const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
        const filterLines = [
          `仓库：${this.queryParams.warehouseId || '全部'}；耗材：${this.queryParams.materialName || '全部'}；规格：${this.queryParams.materialSpeciLike || '全部'}；型号：${this.queryParams.materialModelLike || '全部'}`,
          `供应商：${this.queryParams.supplierKeyword || '全部'}；单号：${this.queryParams.billNo || '全部'}；单据类型：${(Array.isArray(this.queryParams.billType) && this.queryParams.billType.length > 0) ? this.queryParams.billType.map(v => resolveBillType(v)).join('、') : '全部'}`,
        ];
        await exportWarehousePsiDetailStyledXlsx({
          rows,
          beginDate: this.queryParams.beginDate || '',
          endDate: (this.queryParams.endDate && String(this.queryParams.endDate).slice(0, 10)) || this.queryParams.beginDate || '',
          fileName: `进销存明细表${dateStr}.xlsx`,
          resolveBillType,
          filterLines,
        });
      } catch (e) {
        console.error(e);
        this.$message && this.$message.error('导出失败，请稍后重试');
      } finally {
        this.loading = false;
      }
    },
  }

};
</script>

<style>
.app-container.first-inventory-page {
  padding-top: 0 !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
  padding-bottom: 0 !important;
  display: flex;
  flex-direction: column;
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}

.first-inventory-page .pagination-wrapper {
  display: flex !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
  flex: 0 0 auto !important;
  gap: 12px !important;
  margin-top: 4px !important;
  margin-bottom: 0 !important;
  padding: 4px 0 6px !important;
  min-height: 40px !important;
  overflow: visible !important;
}
.first-inventory-page .pagination-wrapper .pagination-summary {
  flex: 0 1 auto;
  min-width: 0;
  font-size: 14px;
  line-height: 32px;
  /* 文字与明细表头同色 */
  color: #404854 !important;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.first-inventory-page .pagination-wrapper .pagination-summary .summary-label {
  font-weight: 700;
  color: #404854 !important;
}
.first-inventory-page .pagination-wrapper .pagination-summary .summary-num {
  color: #f56c6c !important;
  font-weight: 600;
}
.first-inventory-page .pagination-wrapper .pagination-container {
  position: relative !important;
  height: auto !important;
  min-height: 32px !important;
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  margin-left: auto !important;
  padding: 0 4px !important;
  flex: 0 0 auto !important;
  overflow: visible !important;
  background: transparent !important;
}
.first-inventory-page .pagination-wrapper .pagination-container .el-pagination {
  position: relative !important;
  right: auto !important;
  padding: 0 !important;
  white-space: nowrap;
  display: flex !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
}

.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical {
  width: 8px !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #909090 !important;
  border-radius: 4px !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #707070 !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #e8e8e8 !important;
  border-radius: 4px !important;
}

.first-inventory-page .el-table th .cell {
  white-space: nowrap;
}

/* 单价/单位/数量/库存数量/金额 表头色（与库存明细查询一致） */
.first-inventory-page .inv-detail-main-table th.col-header-accent > .cell,
.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th.col-header-accent .cell,
.first-inventory-page .inv-detail-main-table .el-table__fixed-header-wrapper th.col-header-accent .cell {
  color: #513AEF !important;
  font-weight: 700 !important;
}

/* 主列表：收紧单元格左右间距 */
.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th .cell,
.first-inventory-page .inv-detail-main-table .el-table__fixed-header-wrapper th .cell,
.first-inventory-page .inv-detail-main-table .el-table__body td.el-table__cell > .cell,
.first-inventory-page .inv-detail-main-table .el-table__fixed-body-wrapper td.el-table__cell > .cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
}

/* 勾选/序号列 sticky（对齐库存明细查询） */
.first-inventory-page .inv-detail-main-table.el-table {
  position: relative;
}
.first-inventory-page .inv-detail-main-table th.inv-select-col,
.first-inventory-page .inv-detail-main-table td.inv-select-col,
.first-inventory-page .inv-detail-main-table th.el-table-column--selection,
.first-inventory-page .inv-detail-main-table td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
  z-index: 3;
  box-sizing: border-box !important;
  border-right: 1px solid #e2e8f0;
}
.first-inventory-page .inv-detail-main-table th.inv-index-col,
.first-inventory-page .inv-detail-main-table td.inv-index-col {
  position: sticky !important;
  left: 48px !important;
  z-index: 3;
  box-sizing: border-box !important;
  border-right: 1px solid #e2e8f0;
}
.first-inventory-page .inv-detail-main-table th.inv-select-col,
.first-inventory-page .inv-detail-main-table th.el-table-column--selection,
.first-inventory-page .inv-detail-main-table th.inv-index-col {
  z-index: 4;
  background-color: #f1f5f9 !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body tr:not(.inv-row-selected):not(:hover) > td.inv-select-col,
.first-inventory-page .inv-detail-main-table .el-table__body tr:not(.inv-row-selected):not(:hover) > td.el-table-column--selection,
.first-inventory-page .inv-detail-main-table .el-table__body tr:not(.inv-row-selected):not(:hover) > td.inv-index-col {
  background-color: #fff !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body tr.el-table__row--striped:not(.inv-row-selected):not(:hover) > td.inv-select-col,
.first-inventory-page .inv-detail-main-table .el-table__body tr.el-table__row--striped:not(.inv-row-selected):not(:hover) > td.el-table-column--selection,
.first-inventory-page .inv-detail-main-table .el-table__body tr.el-table__row--striped:not(.inv-row-selected):not(:hover) > td.inv-index-col {
  background-color: #fafafa !important;
}
.first-inventory-page .inv-detail-main-table td.inv-select-col .cell,
.first-inventory-page .inv-detail-main-table td.el-table-column--selection .cell,
.first-inventory-page .inv-detail-main-table td.inv-index-col .cell,
.first-inventory-page .inv-detail-main-table th.inv-select-col .cell,
.first-inventory-page .inv-detail-main-table th.el-table-column--selection .cell,
.first-inventory-page .inv-detail-main-table th.inv-index-col .cell {
  background-color: transparent !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body tr.el-table__row,
.first-inventory-page .inv-detail-main-table .el-table__body tr.el-table__row:hover {
  transition: none !important;
  transform: none !important;
  box-shadow: none !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body tr > td,
.first-inventory-page .inv-detail-main-table .el-table__body tr > td .cell {
  transition: none !important;
}

/* 表头字号/字重对齐库存明细查询（14px / 700）；行高仍 42px */
.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th,
.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 14px !important;
  font-weight: 700 !important;
  letter-spacing: 0.02em;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
}
.first-inventory-page .inv-detail-main-table .el-table__header th.gutter {
  background-color: #f1f5f9 !important;
}
.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  color: #334155 !important;
  font-size: 14px !important;
  font-weight: 700 !important;
  text-align: center !important;
  height: 42px !important;
  line-height: 20px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
}
.first-inventory-page .inv-detail-main-table .caret-wrapper {
  height: 34px !important;
  width: 24px !important;
  flex-shrink: 0;
  vertical-align: middle !important;
}
.first-inventory-page .inv-detail-main-table .sort-caret {
  left: 7px !important;
}
.first-inventory-page .inv-detail-main-table .sort-caret.ascending {
  border-bottom-color: rgba(48, 49, 51, 0.35);
  top: 5px !important;
}
.first-inventory-page .inv-detail-main-table .sort-caret.descending {
  border-top-color: rgba(48, 49, 51, 0.35);
  bottom: 7px !important;
}
.first-inventory-page .inv-detail-main-table .ascending .sort-caret.ascending {
  border-bottom-color: #2563EB;
}
.first-inventory-page .inv-detail-main-table .descending .sort-caret.descending {
  border-top-color: #2563EB;
}
.first-inventory-page .inv-detail-main-table .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body td.el-table__cell > .cell {
  height: 42px !important;
  line-height: 20px !important;
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body td.is-center > .cell {
  justify-content: center !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body td.is-left > .cell {
  justify-content: flex-start !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body td.is-right > .cell {
  justify-content: flex-end !important;
}
.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th .cell,
.first-inventory-page .inv-detail-main-table .el-table__fixed-header-wrapper th .cell,
.first-inventory-page .inv-detail-main-table .el-table__body td.el-table__cell > .cell,
.first-inventory-page .inv-detail-main-table .el-table__fixed-body-wrapper td.el-table__cell > .cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
}

.inv-psi-query .ctk-list-toolbar .toolbar-more-search .more-search-type,
.inv-psi-query .ctk-list-toolbar .toolbar-more-search .more-search-type.el-select,
.inv-psi-query .ctk-list-toolbar .toolbar-more-search .el-select {
  width: 148px !important;
  min-width: 148px !important;
  max-width: 148px !important;
}
.inv-psi-query .ctk-list-toolbar .toolbar-more-search .el-select > .el-input,
.inv-psi-query .ctk-list-toolbar .toolbar-more-search .el-select .el-input__inner {
  width: 148px !important;
  max-width: 148px !important;
}
.inv-psi-query .ctk-list-toolbar .toolbar-more-search .el-select-dropdown {
  min-width: 148px !important;
}

.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td.inv-select-col,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td.el-table-column--selection,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td.inv-index-col,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td.inv-select-col .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td.el-table-column--selection .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td.inv-index-col .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table--enable-row-hover .el-table__body tr:hover > td.el-table__cell {
  background-color: #D6EBFF !important;
  background: #D6EBFF !important;
}
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td.inv-select-col,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td.el-table-column--selection,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td.inv-index-col,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td.inv-select-col .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td.el-table-column--selection .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td.inv-index-col .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.el-table__row--striped.inv-row-selected > td,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.el-table__row--striped.inv-row-selected > td .cell {
  background-color: #B8DAFF !important;
  background: #B8DAFF !important;
}
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td.inv-select-col,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td.el-table-column--selection,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td.inv-index-col,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td.inv-select-col .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td.el-table-column--selection .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td.inv-index-col .cell {
  background-color: #A0CBFF !important;
  background: #A0CBFF !important;
}
</style>

<style scoped>
.app-container {
  margin-top: 0;
  padding-top: 0 !important;
  display: flex;
  flex-direction: column;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
}

.query-item-inline {
  display: inline-block;
  margin-right: 16px;
  margin-bottom: 2px;
}

.query-select-wrapper {
  width: 180px;
}

.more-search-dynamic-field {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 6px;
  height: 32px;
}
.more-search-label {
  color: #606266;
  font-size: 12px;
  line-height: 32px;
  white-space: nowrap;
}

.ctk-query-top-fields {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
  margin-bottom: 8px;
  box-sizing: border-box;
}
.ctk-more-search-bar--hidden {
  display: none !important;
  height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
}
.more-search-type {
  width: 148px;
  min-width: 148px;
  max-width: 148px;
}
.more-search-input--dynamic {
  width: 180px;
}

.query-row-second {
  margin-top: 0;
  margin-bottom: 0;
}

.query-row-second-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  width: 100%;
  gap: 8px;
  padding-bottom: 0;
}

.query-row-second-inner .el-form-item {
  flex: 0 0 auto;
  margin-bottom: 0 !important;
  margin-right: 0;
  white-space: nowrap;
}

.query-row-second-inner .el-form-item .el-form-item__content {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}

.ctk-query-actions {
  margin-left: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.query-item-date-range .query-date-start,
.query-item-date-range .query-date-end {
  width: 138px;
}
.query-item-date-range .query-date-start {
  margin-right: 6px;
}
.query-item-date-range .query-date-end {
  margin-left: 6px;
}
.query-item-date-range .query-date-sep {
  margin: 0 2px;
  flex-shrink: 0;
}

.form-fields-container {
  margin-bottom: 4px;
  margin-top: 0;
  margin-left: 0;
  margin-right: 0;
  flex: 0 0 auto;
}

.ctk-list-toolbar.list-toolbar {
  margin-top: 0 !important;
  margin-bottom: 4px !important;
  flex: 0 0 auto;
  flex-wrap: nowrap !important;
  align-items: center !important;
}
.ctk-list-toolbar .list-toolbar-right {
  flex-wrap: nowrap !important;
  flex-shrink: 0;
}

.table-container {
  margin-top: 0;
  margin-bottom: 0;
  overflow: hidden;
  width: 100%;
  min-width: 0;
  min-height: 0;
  margin-left: 0;
  margin-right: 0;
  position: relative;
  flex: 1 1 auto;
}

.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar:vertical {
  width: 8px !important;
}
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-track,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #e8e8e8 !important;
  border-radius: 4px !important;
}
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #909090 !important;
  border-radius: 4px !important;
}
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #707070 !important;
}

/* 与库存明细一致：表头/单元格左右 6px，上下由 42px 行高控制 */
.table-container ::v-deep .inv-detail-main-table th.el-table__cell {
  padding: 0 6px !important;
}

.table-container ::v-deep .inv-detail-main-table td.el-table__cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
}

.table-container ::v-deep .inv-detail-main-table thead th.el-table__cell > .cell,
.table-container ::v-deep .inv-detail-main-table tbody td.el-table__cell > .cell {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  word-break: normal;
}

.table-container ::v-deep .inv-detail-main-table .cell {
  padding-left: 6px;
  padding-right: 6px;
}

.table-container ::v-deep .el-table th.col-serial-center .cell {
  text-align: center !important;
  justify-content: center;
}

.table-container ::v-deep .col-serial-center-text {
  display: block;
  width: 100%;
}

.psi-bill-type-tag {
  display: inline-block;
  min-width: 36px;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 12px;
  line-height: 20px;
  text-align: center;
  border: 1px solid transparent;
  box-sizing: border-box;
  font-weight: 500;
}
.psi-bill-type-tag--in {
  color: #15803d;
  background: #dcfce7;
  border-color: #86efac;
}
.psi-bill-type-tag--out {
  color: #b91c1c;
  background: #fee2e2;
  border-color: #fca5a5;
}
.psi-bill-type-tag--refund-goods {
  color: #c2410c;
  background: #ffedd5;
  border-color: #fdba74;
}
.psi-bill-type-tag--refund-depot {
  color: #6d28d9;
  background: #ede9fe;
  border-color: #c4b5fd;
}
.psi-bill-type-tag--transfer {
  color: #1d4ed8;
  background: #dbeafe;
  border-color: #93c5fd;
}
.psi-bill-type-tag--stocktake {
  color: #a16207;
  background: #fef9c3;
  border-color: #fde047;
}
.psi-bill-type-tag--initial {
  color: #0f766e;
  background: #ccfbf1;
  border-color: #5eead4;
}
.psi-bill-type-tag--scrap {
  color: #9d174d;
  background: #fce7f3;
  border-color: #f9a8d4;
}
.psi-bill-type-tag--other {
  color: #475569;
  background: #f1f5f9;
  border-color: #cbd5e1;
}

/* 集采：与库存明细查询同款是/否胶囊 */
.first-inventory-page .material-yn-btn {
  display: inline-block;
  min-width: 36px;
  padding: 1px 10px;
  border-radius: 999px;
  font-size: 12px;
  line-height: 20px;
  text-align: center;
  cursor: default;
  user-select: none;
  box-sizing: border-box;
  font-weight: 500;
  border: 1px solid transparent;
}
.first-inventory-page .material-yn-btn--yes {
  color: #1d4ed8;
  background-color: #eff6ff;
  border-color: #bfdbfe;
}
.first-inventory-page .material-yn-btn--no {
  color: #64748b;
  background-color: #f8fafc;
  border-color: #e2e8f0;
}
</style>
