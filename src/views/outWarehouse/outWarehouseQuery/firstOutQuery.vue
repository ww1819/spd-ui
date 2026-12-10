<template>
  <div class="app-container list-page first-inventory-page ctk-detail-out-query">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <div class="ctk-query-top-fields">
          <div class="more-search-dynamic-field more-search-field--select">
            <div class="query-select-wrapper more-search-select-wrap">
              <SelectSupplier
                v-model="queryParams.supplerId"
                placeholder="供应商"
              />
            </div>
          </div>
          <div
            v-for="t in moreSearchTypes"
            :key="t"
            class="more-search-dynamic-field"
            :class="(t === 'warehouse' || t === 'department' || t === 'factory') ? 'more-search-field--select' : 'more-search-field--text'"
          >
            <template v-if="t === 'warehouse'">
              <div class="query-select-wrapper more-search-select-wrap">
                <SelectWarehouse
                  v-model="queryParams.warehouseId"
                  excludeWarehouseType="高值"
                  placeholder="仓库"
                />
              </div>
            </template>
            <template v-else-if="t === 'department'">
              <div class="query-select-wrapper more-search-select-wrap">
                <SelectDepartment v-model="queryParams.departmentId" />
              </div>
            </template>
            <template v-else-if="t === 'factory'">
              <div class="query-select-wrapper more-search-select-wrap">
                <SelectFactory v-model="queryParams.queryFactoryId" placeholder="生产厂家" />
              </div>
            </template>
            <el-input
              v-else
              v-model="moreSearchKeywords[t]"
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
            <el-form-item prop="financeCategoryIds" class="query-item-inline">
              <div class="query-select-wrapper more-search-select-wrap ctk-category-multi">
                <SelectFinanceCategoryLow v-model="queryParams.financeCategoryIds" :multiple="true" placeholder="财务分类多选" />
              </div>
            </el-form-item>
            <el-form-item prop="warehouseCategoryIds" class="query-item-inline">
              <div class="query-select-wrapper more-search-select-wrap ctk-category-multi">
                <SelectWarehouseCategoryLow v-model="queryParams.warehouseCategoryIds" :multiple="true" placeholder="库房分类多选" />
              </div>
            </el-form-item>
            <el-form-item prop="billType" class="query-item-inline">
              <el-select v-model="queryParams.billType" placeholder="单据类型"
                         clearable class="more-search-short-select">
                <el-option v-for="dict in dict.type.out_warehouse_bill_type"
                           :key="dict.value"
                           :label="formatCtkBillTypeLabel(dict.value)"
                           :value="dict.value"
                />
              </el-select>
            </el-form-item>
            <el-form-item prop="isGz" class="query-item-inline">
              <el-select v-model="queryParams.isGz" placeholder="高值" clearable class="more-search-short-select">
                <el-option label="是" value="1" />
                <el-option label="否" value="2" />
              </el-select>
            </el-form-item>
            <el-form-item prop="materialIsProcure" class="query-item-inline">
              <el-select v-model="queryParams.materialIsProcure" placeholder="集采" clearable class="more-search-short-select">
                <el-option label="是" value="1" />
                <el-option label="否" value="2" />
              </el-select>
            </el-form-item>
            <el-form-item prop="isBilling" class="query-item-inline">
              <el-select v-model="queryParams.isBilling" placeholder="计费"
                         clearable class="more-search-short-select">
                <el-option label="是" value="1" />
                <el-option label="否" value="0" />
              </el-select>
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
        <el-tooltip content="单表导出，列布局与枣强出退库明细表一致（后端生成 xlsx，不按供应商拆分）" placement="top" :open-delay="3000">
          <el-button
            type="success"
            size="small"
            icon="el-icon-document"
            class="spd-btn"
            @click="handleExportOverall"
            v-hasPermi="['outWarehouse:outWarehouseQuery:exportOverall']"
          >整体导出</el-button>
        </el-tooltip>
        <el-tooltip content="出退库明细简表（按供应商）：每供应商一段，段内拆分耗材/试剂；同产品（名称+规格+单位+价格）合计数量金额；段末分类合计；文末按供应商×耗材/试剂合计后再总计" placement="top" :open-delay="3000">
          <el-button
            type="primary"
            size="small"
            icon="el-icon-s-order"
            class="spd-btn"
            @click="handleExportSupplierSimple"
          >简表(供应商)</el-button>
        </el-tooltip>
      </div>
      <div class="list-toolbar-right">
        <div
          class="toolbar-more-search"
          @mouseenter="onToolbarMoreEnter"
          @mouseleave="onToolbarMoreLeave"
        >
          <span class="more-search-label">更多检索</span>
          <el-select
            ref="toolbarMoreSelect"
            v-model="moreSearchTypes"
            multiple
            collapse-tags
            filterable
            size="small"
            :popper-append-to-body="false"
            placeholder="选择检索条件（可多选）"
            class="more-search-type"
            @change="onMoreSearchTypesChange"
            @visible-change="onToolbarMoreVisibleChange"
          >
            <el-option
              v-for="opt in moreSearchOptions"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </div>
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
      ref="ctkDetailTable"
      class="ctk-detail-main-table"
      :key="'ctk-detail-table-' + tableColumnEpoch"
      v-loading="loading"
      :data="warehouseList"
      :row-key="getDetailRowKey"
      :row-class-name="ctkDetailRowClassName"
      @selection-change="handleSelectionChange"
      @row-dblclick="handleDetailRowDblclick"
      @header-dragend="onDetailHeaderDragend"
      :height="tableHeight"
      border
      stripe
    >
      <el-table-column type="selection" width="55" align="center" header-align="center" class-name="ctk-select-col col-serial-center" />
      <el-table-column label="序号" width="55" align="center" header-align="center" class-name="col-serial-center" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span class="col-serial-center-text">{{ (queryParams.pageNum - 1) * queryParams.pageSize + scope.$index + 1 }}</span>
        </template>
      </el-table-column>
      <template v-for="item in tableColumnItems">
        <el-table-column
          v-if="Number(item.col.key) === 0"
          :key="'tc-' + tableColumnEpoch + '-0'"
          label="单据类型"
          prop="billType"
          show-overflow-tooltip
          resizable
          class-name="col-serial-center"
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ formatCtkBillTypeLabel(scope.row.billType) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 1"
          :key="'tc-' + tableColumnEpoch + '-1'"
          label="产品编码"
          prop="materialCode"
          show-overflow-tooltip
          resizable
          :class-name="(item.col.align || 'left') === 'left' ? 'ctk-col-left' : ''"
          :sortable="!!item.col.sortable"
          :sort-method="sortByMaterialCode"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 2"
          :key="'tc-' + tableColumnEpoch + '-2'"
          label="产品名称"
          prop="materialName"
          label-class-name="list-th-accent"
          header-cell-class-name="list-th-accent"
          show-overflow-tooltip
          resizable
          :class-name="(item.col.align || 'left') === 'left' ? 'ctk-col-left' : ''"
          :sortable="!!item.col.sortable"
          :sort-method="sortByMaterialName"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 3"
          :key="'tc-' + tableColumnEpoch + '-3'"
          label="规格"
          prop="materialSpeci"
          show-overflow-tooltip
          resizable
          :class-name="(item.col.align || 'left') === 'left' ? 'ctk-col-left' : ''"
          :sortable="!!item.col.sortable"
          :sort-method="sortBySpeci"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 4"
          :key="'tc-' + tableColumnEpoch + '-4'"
          label="型号"
          prop="materialModel"
          show-overflow-tooltip
          resizable
          :class-name="(item.col.align || 'left') === 'left' ? 'ctk-col-left' : ''"
          :sortable="!!item.col.sortable"
          :sort-method="sortByModel"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 5"
          :key="'tc-' + tableColumnEpoch + '-5'"
          label="单位"
          prop="unitName"
          show-overflow-tooltip
          resizable
          :class-name="(item.col.align || 'left') === 'left' ? 'ctk-col-left' : ''"
          :sortable="!!item.col.sortable"
          :sort-method="sortByUnitName"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 6"
          :key="'tc-' + tableColumnEpoch + '-6'"
          label="数量"
          prop="materialQty"
          label-class-name="list-th-accent"
          header-cell-class-name="list-th-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByMaterialQty"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.materialQty !== null && scope.row.materialQty !== undefined">{{ formatQty(scope.row.materialQty) }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 7"
          :key="'tc-' + tableColumnEpoch + '-7'"
          label="单价"
          prop="unitPrice"
          label-class-name="list-th-accent"
          header-cell-class-name="list-th-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByUnitPrice"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.unitPrice !== null && scope.row.unitPrice !== undefined">{{ formatPrice(scope.row.unitPrice) }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 8"
          :key="'tc-' + tableColumnEpoch + '-8'"
          label="金额"
          prop="materialAmt"
          label-class-name="list-th-accent"
          header-cell-class-name="list-th-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.materialAmt !== null && scope.row.materialAmt !== undefined">{{ formatAmount(scope.row.materialAmt) }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 9"
          :key="'tc-' + tableColumnEpoch + '-9'"
          label="批号"
          prop="batchNumber"
          show-overflow-tooltip
          resizable
          :class-name="(item.col.align || 'left') === 'left' ? 'ctk-col-left' : ''"
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 10"
          :key="'tc-' + tableColumnEpoch + '-10'"
          label="生产日期"
          prop="beginDate"
          show-overflow-tooltip
          resizable
          :class-name="(item.col.align || 'left') === 'left' ? 'ctk-col-left' : ''"
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ parseTime(scope.row.beginDate, '{y}-{m}-{d}') }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 11"
          :key="'tc-' + tableColumnEpoch + '-11'"
          label="有效期"
          prop="endDate"
          show-overflow-tooltip
          resizable
          :class-name="(item.col.align || 'left') === 'left' ? 'ctk-col-left' : ''"
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ parseTime(scope.row.endDate, '{y}-{m}-{d}') }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 12"
          :key="'tc-' + tableColumnEpoch + '-12'"
          label="生产厂家"
          prop="factoryName"
          show-overflow-tooltip
          resizable
          :class-name="(item.col.align || 'left') === 'left' ? 'ctk-col-left' : ''"
          :sortable="!!item.col.sortable"
          :sort-method="sortByFactory"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 13"
          :key="'tc-' + tableColumnEpoch + '-13'"
          label="供应商"
          prop="supplierName"
          show-overflow-tooltip
          resizable
          :class-name="(item.col.align || 'left') === 'left' ? 'ctk-col-left' : ''"
          :sortable="!!item.col.sortable"
          :sort-method="sortBySupplier"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ scope.row.supplierName || (scope.row.supplier && scope.row.supplier.name) || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 14"
          :key="'tc-' + tableColumnEpoch + '-14'"
          label="仓库"
          prop="warehouseName"
          show-overflow-tooltip
          resizable
          :class-name="(item.col.align || 'left') === 'left' ? 'ctk-col-left' : ''"
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 15"
          :key="'tc-' + tableColumnEpoch + '-15'"
          label="科室"
          prop="departmentName"
          show-overflow-tooltip
          resizable
          :class-name="(item.col.align || 'left') === 'left' ? 'ctk-col-left' : ''"
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 16"
          :key="'tc-' + tableColumnEpoch + '-16'"
          label="业务单号"
          prop="billNo"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 17"
          :key="'tc-' + tableColumnEpoch + '-17'"
          label="制单日期"
          prop="createTime"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d}') }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 18"
          :key="'tc-' + tableColumnEpoch + '-18'"
          label="制单人"
          prop="createrNickName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ scope.row.createrNickName || scope.row.createrUserName || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 19"
          :key="'tc-' + tableColumnEpoch + '-19'"
          label="审核日期"
          prop="auditDate"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ parseTime(scope.row.auditDate, '{y}-{m}-{d}') }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 20"
          :key="'tc-' + tableColumnEpoch + '-20'"
          label="审核人"
          prop="auditNickName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ scope.row.auditNickName || scope.row.auditUserName || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 21"
          :key="'tc-' + tableColumnEpoch + '-21'"
          label="批次"
          prop="batchNo"
          show-overflow-tooltip
          resizable
          :class-name="(item.col.align || 'left') === 'left' ? 'ctk-col-left' : ''"
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ scope.row.batchNo || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 22"
          :key="'tc-' + tableColumnEpoch + '-22'"
          label="注册证号"
          prop="material.registerNo"
          show-overflow-tooltip
          resizable
          :class-name="(item.col.align || 'left') === 'left' ? 'ctk-col-left' : ''"
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 23"
          :key="'tc-' + tableColumnEpoch + '-23'"
          label="包装规格"
          prop="material.packageSpeci"
          show-overflow-tooltip
          resizable
          :class-name="(item.col.align || 'left') === 'left' ? 'ctk-col-left' : ''"
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 24"
          :key="'tc-' + tableColumnEpoch + '-24'"
          label="库房分类"
          prop="material.fdWarehouseCategory.warehouseCategoryName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 25"
          :key="'tc-' + tableColumnEpoch + '-25'"
          label="财务分类"
          prop="material.fdFinanceCategory.financeCategoryName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 26"
          :key="'tc-' + tableColumnEpoch + '-26'"
          label="储存方式"
          prop="material.isWay"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <dict-tag v-if="scope.row.material" :options="dict.type.way_status" :value="scope.row.material.isWay"/>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 27"
          :key="'tc-' + tableColumnEpoch + '-27'"
          label="计费"
          class-name="col-yn-center"
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="formatBillingYesNo(scope.row) === '--'">--</span>
            <span
              v-else
              class="material-yn-btn"
              :class="isBillingYes(scope.row) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ formatBillingYesNo(scope.row) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 28"
          :key="'tc-' + tableColumnEpoch + '-28'"
          label="集采"
          class-name="col-yn-center"
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="formatProcureYesNo(scope.row) === '--'">--</span>
            <span
              v-else
              class="material-yn-btn"
              :class="isProcureYes(scope.row) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ formatProcureYesNo(scope.row) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 29"
          :key="'tc-' + tableColumnEpoch + '-29'"
          label="备注"
          prop="remark"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ scope.row.remark || (scope.row.material && scope.row.material.remark) || '--' }}</span>
          </template>
        </el-table-column>
      </template>
    </el-table>
    </div>

    <div class="pagination-wrapper">
      <div class="pagination-summary">
        <span class="summary-label">合计：</span>总数量: <span class="summary-num">{{ formatQty(totalInfo.totalQty) }}</span>，总金额: <span class="summary-amt">{{ formatAmount(totalInfo.totalAmt) }}</span>，当前页数量: <span class="summary-num">{{ pageTotalQtyFormatted }}</span>，当前页金额: <span class="summary-amt">{{ pageTotalAmtFormatted }}</span>
      </div>
      <div class="pagination-container">
        <el-pagination
          background
          :current-page="queryParams.pageNum"
          :page-size="queryParams.pageSize"
          :page-sizes="[10, 20, 30, 50]"
          :total="total"
          :pager-count="7"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>
  </div>
</template>

<script>
import { listCTKWarehouse} from "@/api/warehouse/outWarehouse";
import { formatQuantity } from '@/utils/format-quantity'
import { formatAmount as formatAmountByTenant, formatPrice as formatPriceByTenant } from '@/utils/moneyFormat'
import { exportCTKWarehouseDetailStyledXlsx, exportCTKWarehouseDetailSupplierSimpleXlsx } from "@/utils/departmentOutSummaryExport";
import { saveUserUiConfig } from "@/api/system/userUiConfig";
import SelectWarehouse from '@/components/SelectModel/SelectWarehouse';
import SelectDepartment from '@/components/SelectModel/SelectDepartment';
import SelectSupplier from '@/components/SelectModel/SelectSupplier';
import SelectFactory from '@/components/SelectModel/SelectFactory';
import SelectUser from '@/components/SelectModel/SelectUser';
import SelectFinanceCategoryLow from '@/components/SelectModel/SelectFinanceCategoryLow';
import SelectWarehouseCategoryLow from '@/components/SelectModel/SelectWarehouseCategoryLow';
import RightToolbar from "@/components/RightToolbar";
import TableColumnSettingDialog from "@/components/TableColumnSettingDialog";
import { createTableColumnSettingsMixin } from "@/mixins/tableColumnSettings";

import SelectInventory from '@/components/SelectModel/SelectInventory';

function createDefaultFirstOutQueryColumns() {
  return [
    { key: 0, label: "单据类型", visible: true, width: 100, align: "center", sortable: false },
    { key: 1, label: "产品编码", visible: true, width: 145, align: "left", sortable: true },
    { key: 2, label: "产品名称", visible: true, width: 185, align: "left", sortable: true },
    { key: 3, label: "规格", visible: true, width: 110, align: "left", sortable: true },
    { key: 4, label: "型号", visible: true, width: 100, align: "left", sortable: true },
    { key: 5, label: "单位", visible: true, width: 100, align: "left", sortable: true },
    { key: 6, label: "数量", visible: true, width: 110, align: "center", sortable: true },
    { key: 7, label: "单价", visible: true, width: 130, align: "center", sortable: true },
    { key: 8, label: "金额", visible: true, width: 120, align: "center", sortable: false },
    { key: 9, label: "批号", visible: true, width: 100, align: "left", sortable: false },
    { key: 10, label: "生产日期", visible: true, width: 120, align: "left", sortable: false },
    { key: 11, label: "有效期", visible: true, width: 120, align: "left", sortable: false },
    { key: 12, label: "生产厂家", visible: true, width: 180, align: "left", sortable: true },
    { key: 13, label: "供应商", visible: true, width: 200, align: "left", sortable: true },
    { key: 14, label: "仓库", visible: true, width: 120, align: "left", sortable: false },
    { key: 15, label: "科室", visible: true, width: 120, align: "left", sortable: false },
    { key: 16, label: "业务单号", visible: true, width: 160, align: "center", sortable: false },
    { key: 17, label: "制单日期", visible: true, width: 120, align: "center", sortable: false },
    { key: 18, label: "制单人", visible: true, width: 100, align: "center", sortable: false },
    { key: 19, label: "审核日期", visible: true, width: 120, align: "center", sortable: false },
    { key: 20, label: "审核人", visible: true, width: 100, align: "center", sortable: false },
    { key: 21, label: "批次", visible: true, width: 220, align: "left", sortable: false },
    { key: 22, label: "注册证号", visible: true, width: 140, align: "left", sortable: false },
    { key: 23, label: "包装规格", visible: true, width: 120, align: "left", sortable: false },
    { key: 24, label: "库房分类", visible: true, width: 120, align: "center", sortable: false },
    { key: 25, label: "财务分类", visible: true, width: 120, align: "center", sortable: false },
    { key: 26, label: "储存方式", visible: true, width: 100, align: "center", sortable: false },
    { key: 27, label: "计费", visible: true, width: 80, align: "center", sortable: false },
    { key: 28, label: "集采", visible: true, width: 90, align: "center", sortable: false },
    { key: 29, label: "备注", visible: true, width: 180, align: "center", sortable: false }
  ];
}

export default {
  name: "firstOutQuery",
  dicts: ['biz_status','bill_type','out_warehouse_bill_type','way_status'],
  components: {SelectWarehouse,SelectDepartment,SelectSupplier,SelectFactory,SelectUser,SelectFinanceCategoryLow,SelectWarehouseCategoryLow,RightToolbar,TableColumnSettingDialog},
  mixins: [
    createTableColumnSettingsMixin({
      createDefaultColumns: createDefaultFirstOutQueryColumns,
      configKey: "out_warehouse_first_query_columns",
      tableRef: "ctkDetailTable",
      // 初始化：固化当前列宽/排序等参数（不恢复系统工厂值）
      initMode: "persist"
    })
  ],
  data() {
    return {
      // 遮罩层（A2：延后拉数前勿卡住转圈）
      loading: false,
      DialogComponentShow: false,
      isShow: true,
      // 选中数组
      ids: [],
      // 当前页勾选行的 rowKey，用于整行选中高亮
      selectedRowKeys: [],
      // 子表选中数据
      checkedStkIoBillEntry: [],
      // 非单个禁用
      single: true,
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      // 总条数
      total: 0,
      // 出/退货表格数据
      warehouseList: [],
      // 合计信息
      totalInfo: {
        totalAmt: 0,
        totalQty: 0
      },
      selectRow: [],
      // 出/退货明细表格数据
      stkIoBillEntryList: [],
      moreSearchTypes: [],
      moreSearchKeywords: {},
      toolbarMoreHover: false,
      toolbarMoreCloseTimer: null,
      tableHeight: 400,
      moreSearchOptions: [
        { value: "factory", label: "生产厂家" },
        { value: "materialName", label: "产品" },
        { value: "billNo", label: "单号" },
        { value: "materialSpeci", label: "规格" },
        { value: "materialModel", label: "型号" },
        { value: "batchNo", label: "批号" },
        { value: "batchNumber", label: "批次号" },
        { value: "warehouse", label: "仓库" },
        { value: "department", label: "出库科室" }
      ],
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      //是否显示
      action: true,
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        billNo: null,
        supplerId: null,
        billDate: null,
        warehouseId: null,
        departmentId: null,
        billStatus: null,
        userId: null,
        billType: null,
        materialNameLike: null,
        materialSpeciLike: null,
        materialModelLike: null,
        supplierKeyword: null,
        factoryKeyword: null,
        queryFactoryId: null,
        batchNo: null,
        batchNumberKeyword: null,
        financeCategoryKeyword: null,
        warehouseCategoryKeyword: null,
        isGz: null,
        isBilling: null,
        materialIsProcure: null,
        financeCategoryIds: [],
        warehouseCategoryIds: [],
        beginDate: this.getStatDate(),
        endDate: this.getEndDate(),
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        billDate: [
          { required: true, message: "出/退货日期不能为空", trigger: "blur" }
        ],
        warehouseId: [
          { required: true, message: "仓库ID不能为空", trigger: "blur" }
        ],
        departmentId: [
          { required: true, message: "科室ID不能为空", trigger: "blur" }
        ],
        billType: [
          { required: true, message: "出/退货类型不能为空", trigger: "change" }
        ],
      }
    };
  },
  computed: {
    moreSearchStorageKey() {
      return "spd.outWarehouse.query.first.moreSearchTypes";
    },
    builtInMoreSearchDefaults() {
      return [];
    },
    /** 当前页数量合计 */
    pageTotalQty() {
      return (this.warehouseList || []).reduce((s, r) => s + Number(r.materialQty || 0), 0);
    },
    pageTotalQtyFormatted() {
      return this.formatQty(this.pageTotalQty);
    },
    /** 当前页金额合计（格式化） */
    pageTotalAmtFormatted() {
      const amt = (this.warehouseList || []).reduce((s, r) => s + Number(r.materialAmt || 0), 0);
      return this.formatAmount(amt);
    },
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateTableHeight());
    }
  },
  created() {
    // A2：与到货验收一致，不在 created 同步拉数，先让查询壳完成首屏绘制
    this.moreSearchTypes = this.loadMoreSearchDefaults();
    this.onMoreSearchTypesChange(this.moreSearchTypes);
    this._columnConfigReady = this.loadUserColumnConfig();
  },
  mounted() {
    window.addEventListener('resize', this.updateTableHeight);
    this.$nextTick(() => {
      this.updateTableHeight();
      // 二次测量：等页签/搜索区完成布局后再算表高，避免翻页被挤出视口
      setTimeout(() => this.updateTableHeight(), 80);
      // 下一帧再请求列表，保证页面壳先可见
      requestAnimationFrame(() => {
        Promise.resolve(this._columnConfigReady).finally(() => {
          this.getList();
        });
      });
    });
  },
  activated() {
    this.$nextTick(() => this.updateTableHeight());
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.updateTableHeight);
  },
  methods: {
    /** 表头拖拽改宽后写回列设置，供初始化/保存保留 */
    onDetailHeaderDragend(newWidth, _oldWidth, column) {
      if (!column || column.type === "selection" || column.type === "index") return;
      const label = column.label != null ? String(column.label) : "";
      if (!label) return;
      const col = (this.columns || []).find(c => c && String(c.label) === label);
      if (!col) return;
      const w = Number(newWidth);
      if (!Number.isFinite(w) || w < 40) return;
      col.width = Math.min(800, Math.round(w));
    },
    /** 初始化：只保留当前列间距与位置，绝不回退系统默认 */
    initColumnConfig() {
      if (typeof this.syncColumnWidthsFromTable === "function") {
        this.syncColumnWidthsFromTable();
      }
      const hiddenKeys = (this.columns || []).filter(c => !c.visible).map(c => c.key);
      const widths = {};
      const aligns = {};
      const sortables = {};
      (this.columns || []).forEach(c => {
        widths[String(c.key)] = Number(c.width) || 120;
        aligns[String(c.key)] = c.align || "center";
        sortables[String(c.key)] = !!c.sortable;
      });
      const orderKeys =
        this.columnOrder && this.columnOrder.length
          ? this.columnOrder.slice()
          : (this.columns || []).map(c => c.key);
      saveUserUiConfig({
        configKey: this.columnConfigKey,
        configValue: JSON.stringify({
          hiddenKeys,
          widths,
          aligns,
          sortables,
          orderKeys
        })
      })
        .then(() => {
          this.$modal.msgSuccess("已保留当前列间距与位置");
          this.refreshTableColumns();
        })
        .catch(() => {
          this.$modal.msgSuccess("已保留当前列间距与位置（本地）");
          this.refreshTableColumns();
        });
    },
    updateTableHeight() {
      this.$nextTick(() => {
        const panel = this.$refs.tablePanel;
        if (!panel) return;
        // 预留翻页行空间，避免测量瞬时偏大把底部裁掉
        const h = Math.floor(panel.clientHeight);
        if (h > 120) {
          this.tableHeight = h;
          this.$nextTick(() => {
            if (this.$refs.ctkDetailTable && this.$refs.ctkDetailTable.doLayout) {
              this.$refs.ctkDetailTable.doLayout();
            }
          });
        }
      });
    },
    formatNumber(value, scale) {
      const num = Number(value);
      if (Number.isNaN(num)) {
        return (0).toFixed(scale);
      }
      return num.toFixed(scale);
    },
    formatQty(value) {
      return formatQuantity(value)
    },
    formatPrice(value) {
      return formatPriceByTenant(value, '0');
    },
    formatAmount(value) {
      return formatAmountByTenant(value, '0');
    },
    formatBillingYesNo(row) {
      const v = row && row.material ? row.material.isBilling : null;
      if (v === '1' || v === 1) return '是';
      if (v === '0' || v === 0 || v === '2' || v === 2) return '否';
      return '--';
    },
    isBillingYes(row) {
      const v = row && row.material ? row.material.isBilling : null;
      return v === '1' || v === 1;
    },
    formatProcureYesNo(row) {
      const v = row && row.material ? row.material.isProcure : null;
      if (v === '1' || v === 1) return '是';
      if (v === '2' || v === 2) return '否';
      return '--';
    },
    isProcureYes(row) {
      const v = row && row.material ? row.material.isProcure : null;
      return v === '1' || v === 1;
    },
    sortByStr(a, b, getVal) {
      const va = (getVal(a) || '').toString().trim();
      const vb = (getVal(b) || '').toString().trim();
      return va.localeCompare(vb, 'zh-CN');
    },
    sortByNum(a, b, prop) {
      const va = Number(a[prop]);
      const vb = Number(b[prop]);
      if (isNaN(va) && isNaN(vb)) return 0;
      if (isNaN(va)) return 1;
      if (isNaN(vb)) return -1;
      return va - vb;
    },
    sortByMaterialCode(a, b) { return this.sortByStr(a, b, r => r.materialCode || ''); },
    sortByMaterialName(a, b) { return this.sortByStr(a, b, r => r.materialName || ''); },
    sortBySpeci(a, b) { return this.sortByStr(a, b, r => r.materialSpeci || ''); },
    sortByModel(a, b) { return this.sortByStr(a, b, r => r.materialModel || ''); },
    sortByUnitName(a, b) { return this.sortByStr(a, b, r => r.unitName || ''); },
    sortByMaterialQty(a, b) { return this.sortByNum(a, b, 'materialQty'); },
    sortByUnitPrice(a, b) { return this.sortByNum(a, b, 'unitPrice'); },
    sortByFactory(a, b) { return this.sortByStr(a, b, r => r.factoryName || ''); },
    sortBySupplier(a, b) {
      return this.sortByStr(a, b, r => r.supplierName || (r.supplier && r.supplier.name) || '');
    },
    /** 查询出/退货列表 */
    getList() {
      this.loading = true;
      const queryParams = this.buildListQueryParams();
      listCTKWarehouse(queryParams).then(response => {
        const rows = response.rows || response || [];
        const pageBase = ((this.queryParams.pageNum || 1) - 1) * (this.queryParams.pageSize || 10);
        this.warehouseList = (rows || []).map((row, idx) => {
          if (row && row._rowKey == null) {
            row._rowKey = `${pageBase + idx}_${row.id || ''}_${row.billNo || ''}_${row.materialCode || ''}`;
          }
          return row;
        });
        // 确保 total 正确设置，优先使用 response.total
        if (response && response.total !== undefined && response.total !== null) {
          this.total = Number(response.total);
        } else {
          this.total = 0;
        }
        console.log('分页数据 - total:', this.total, 'rows:', this.warehouseList.length, 'pageNum:', this.queryParams.pageNum, 'pageSize:', this.queryParams.pageSize, 'response:', response);
        this.totalInfo = response.totalInfo || { totalAmt: 0, totalQty: 0 };
        this.selectedRowKeys = [];
        this.ids = [];
        this.loading = false;
      }).catch(error => {
        console.error('获取数据失败:', error);
        this.warehouseList = [];
        this.total = 0;
        this.totalInfo = { totalAmt: 0, totalQty: 0 };
        this.selectedRowKeys = [];
        this.ids = [];
        this.loading = false;
      });
    },
    getStatDate(){
      // 当前日期往前推5天
      let myDate = new Date();
      myDate.setDate(myDate.getDate() - 5);
      let year = myDate.getFullYear();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let day = myDate.getDate();
      day = day < 10 ? "0" + day : day;
      let statDate = year + "-" + month + "-" + day;
      return statDate;
    },
    getEndDate(){
      // 当前日期
      let myDate = new Date();
      let year = myDate.getFullYear();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let day = myDate.getDate();
      day = day < 10 ? "0" + day : day;
      let endDate = year + "-" + month + "-" + day;
      return endDate;
    },
    //当天日期
    getBillDate(){
      let now = new Date();
      let year = now.getFullYear();
      let month = now.getMonth() + 1;
      let day = now.getDate();
      return year + "-" + month + "-" + day;
    },
    // 取消按钮
    cancel() {
      this.open = false;
      this.reset();
    },
    // 表单重置
    reset() {
      this.form = {
        id: null,
        billNo: null,
        supplerId: null,
        billDate: null,
        warehouseId: null,
        departmentId: null,
        billStatus: null,
        userId: null,
        billType: null,
        delFlag: null,
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null,
        remark: null
      };
      this.stkIoBillEntryList = [];
      this.resetForm("form");
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.resetForm("queryForm");
      this.queryParams.materialNameLike = null;
      this.queryParams.materialSpeciLike = null;
      this.queryParams.materialModelLike = null;
      this.queryParams.supplierKeyword = null;
      this.queryParams.factoryKeyword = null;
      this.queryParams.queryFactoryId = null;
      this.queryParams.batchNo = null;
      this.queryParams.batchNumberKeyword = null;
      this.queryParams.billNo = null;
      this.queryParams.warehouseId = null;
      this.queryParams.departmentId = null;
      this.queryParams.supplerId = null;
      this.queryParams.financeCategoryKeyword = null;
      this.queryParams.warehouseCategoryKeyword = null;
      this.queryParams.financeCategoryIds = [];
      this.queryParams.warehouseCategoryIds = [];
      this.queryParams.materialIsProcure = null;
      this.queryParams.isBilling = null;
      this.moreSearchTypes = this.loadMoreSearchDefaults();
      this.moreSearchKeywords = {};
      this.onMoreSearchTypesChange(this.moreSearchTypes);
      this.handleQuery();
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
    onMoreSearchTypesChange(val) {
      const allow = new Set(this.moreSearchOptions.map(o => o.value));
      const cleaned = (val || []).filter(v => allow.has(v));
      if (cleaned.length !== (val || []).length) {
        this.moreSearchTypes = cleaned;
        val = cleaned;
      }
      const set = new Set(val || []);
      if (!set.has('warehouse')) {
        this.queryParams.warehouseId = null;
      }
      if (!set.has('department')) {
        this.queryParams.departmentId = null;
      }
      Object.keys(this.moreSearchKeywords).forEach(k => {
        if (!set.has(k)) {
          this.$delete(this.moreSearchKeywords, k);
        }
      });
      (val || []).forEach(k => {
        if (k === 'warehouse' || k === 'department') {
          return;
        }
        if (!Object.prototype.hasOwnProperty.call(this.moreSearchKeywords, k)) {
          this.$set(this.moreSearchKeywords, k, '');
        }
      });
    },
    saveMoreSearchDefaults() {
      const bar = this.$refs.moreSearchBar;
      if (bar && typeof bar.saveDefaults === 'function') {
        bar.saveDefaults();
      }
    },
    clearToolbarMoreCloseTimer() {
      if (this.toolbarMoreCloseTimer) {
        clearTimeout(this.toolbarMoreCloseTimer);
        this.toolbarMoreCloseTimer = null;
      }
    },
    setToolbarMoreVisible(visible) {
      const sel = this.$refs.toolbarMoreSelect;
      if (!sel) return;
      if (sel.visible === visible) return;
      sel.visible = visible;
      if (!visible && typeof sel.blur === 'function') {
        sel.blur();
      }
    },
    onToolbarMoreEnter() {
      this.toolbarMoreHover = true;
      this.clearToolbarMoreCloseTimer();
      this.setToolbarMoreVisible(true);
    },
    onToolbarMoreLeave() {
      this.toolbarMoreHover = false;
      this.clearToolbarMoreCloseTimer();
      this.toolbarMoreCloseTimer = setTimeout(() => {
        if (!this.toolbarMoreHover) {
          this.setToolbarMoreVisible(false);
        }
      }, 120);
    },
    onToolbarMoreVisibleChange(visible) {
      if (!visible) {
        this.toolbarMoreHover = false;
      }
    },
    moreSearchTypeLabel(t) {
      const map = {
        factory: '生产厂家',
        materialName: '产品',
        billNo: '单号',
        materialSpeci: '规格',
        materialModel: '型号',
        batchNo: '批号',
        batchNumber: '批次号',
        warehouse: '仓库',
        department: '出库科室'
      };
      return map[t] || t;
    },
    moreSearchPlaceholderFor(t) {
      const map = {
        factory: '生产厂家',
        materialName: '产品名称',
        billNo: '业务单号',
        materialSpeci: '规格',
        materialModel: '型号',
        batchNo: '批号',
        batchNumber: '批次号'
      };
      return map[t] || '请输入';
    },
    buildListQueryParams() {
      const queryParams = { ...this.queryParams };
      queryParams.materialNameLike = null;
      queryParams.materialSpeciLike = null;
      queryParams.materialModelLike = null;
      queryParams.factoryKeyword = null;
      if (queryParams.queryFactoryId === '' || queryParams.queryFactoryId === undefined) {
        queryParams.queryFactoryId = null;
      }
      if (!(this.moreSearchTypes || []).includes('factory')) {
        queryParams.queryFactoryId = null;
      }
      queryParams.batchNo = null;
      queryParams.batchNumberKeyword = null;
      queryParams.billNo = null;
      // 财务/库房分类仅走第二行多选，不再使用关键字框
      queryParams.financeCategoryKeyword = null;
      queryParams.warehouseCategoryKeyword = null;
      // 供应商固定首行：下拉选中 id；不再用关键字模糊
      queryParams.supplierKeyword = null;
      if (queryParams.supplerId === '' || queryParams.supplerId === undefined) {
        queryParams.supplerId = null;
      }
      if (!queryParams.beginDate || queryParams.beginDate === '') {
        queryParams.beginDate = null;
      }
      if (!queryParams.endDate || queryParams.endDate === '') {
        queryParams.endDate = null;
      } else if (queryParams.endDate && queryParams.endDate.length === 10) {
        queryParams.endDate = queryParams.endDate + ' 23:59:59';
      }
      if (Array.isArray(queryParams.financeCategoryIds) && queryParams.financeCategoryIds.length === 0) {
        queryParams.financeCategoryIds = null;
      }
      if (Array.isArray(queryParams.warehouseCategoryIds) && queryParams.warehouseCategoryIds.length === 0) {
        queryParams.warehouseCategoryIds = null;
      }
      const types = this.moreSearchTypes || [];
      if (!types.includes('warehouse')) {
        queryParams.warehouseId = null;
      }
      if (!types.includes('department')) {
        queryParams.departmentId = null;
      }
      types.forEach(t => {
        if (t === 'warehouse' || t === 'department' || t === 'factory') {
          return;
        }
        const raw = this.moreSearchKeywords[t];
        const kw = raw != null ? String(raw).trim() : '';
        if (!kw) {
          return;
        }
        switch (t) {
          case 'factory':
            break;
          case 'materialName':
            queryParams.materialNameLike = kw;
            break;
          case 'billNo':
            queryParams.billNo = kw;
            break;
          case 'materialSpeci':
            queryParams.materialSpeciLike = kw;
            break;
          case 'materialModel':
            queryParams.materialModelLike = kw;
            break;
          case 'batchNo':
            queryParams.batchNo = kw;
            break;
          case 'batchNumber':
            queryParams.batchNumberKeyword = kw;
            break;
          default:
            break;
        }
      });
      Object.keys(queryParams).forEach(key => {
        if (queryParams[key] === '') queryParams[key] = null;
      });
      return queryParams;
    },
    // 多选框选中数据
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.id)
      this.single = selection.length!==1
      this.multiple = !selection.length
      this.selectedRowKeys = (selection || []).map(row => this.getDetailRowKey(row))
    },
    /** 双击行：切换勾选（已选则取消，未选则选中） */
    handleDetailRowDblclick(row) {
      const table = this.$refs.ctkDetailTable;
      if (!table || !row) return;
      const key = this.getDetailRowKey(row);
      const selected = key && this.selectedRowKeys.indexOf(key) !== -1;
      table.toggleRowSelection(row, !selected);
    },
    getDetailRowKey(row) {
      return (row && row._rowKey) || (row && row.id) || '';
    },
    /**
     * 出/退库明细「单据类型」展示：
     * 科室领用(201)→出库，科室退库(401)→退库；其余走字典原文
     */
    formatCtkBillTypeLabel(billType) {
      if (billType == null || billType === '') return '--';
      const v = String(billType);
      if (v === '201') return '出库';
      if (v === '401') return '退库';
      const opts = (this.dict && this.dict.type && (
        this.dict.type.out_warehouse_bill_type || this.dict.type.bill_type
      )) || [];
      const hit = opts.find(d => String(d.value) === v);
      if (!hit || !hit.label) return v;
      const label = String(hit.label);
      if (label.indexOf('科室领用') !== -1 || label === '领用') return '出库';
      if (label.indexOf('科室退库') !== -1 || label === '退货' || label.indexOf('退库') !== -1) return '退库';
      return label;
    },
    /** 勾选行高亮 class；与悬停样式独立 */
    ctkDetailRowClassName({ row }) {
      const key = this.getDetailRowKey(row);
      if (key && this.selectedRowKeys.indexOf(key) !== -1) {
        return 'ctk-row-selected';
      }
      return '';
    },
    /** 复选框选中数据 */
    handleStkIoBillEntrySelectionChange(selection) {
      this.checkedStkIoBillEntry = selection.map(item => item.index)
    },
    /** 与列表筛选一致，拉取导出用全量（最多 10000 条） */
    buildCTKExportRequestParams() {
      return { ...this.buildListQueryParams(), pageNum: 1, pageSize: 10000 };
    },
    /** 导出：按供应商分段，每段标题「供应商+出/退库明细+日期」、全列表头、明细、空行、合计数量/金额（红色） */
    async handleExport() {
      const requestParams = this.buildCTKExportRequestParams();
      this.loading = true;
      try {
        const response = await listCTKWarehouse(requestParams);
        const rows = response.rows || [];
        if (!rows.length) {
          this.$message && this.$message.warning('暂无数据可导出');
          return;
        }
        const wayOpts = this.dict.type.way_status || [];
        const resolveWay = v => {
          if (v == null || v === '') return '';
          const hit = wayOpts.find(d => String(d.value) === String(v));
          return hit ? hit.label : String(v);
        };
        const now = new Date();
        const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
        await exportCTKWarehouseDetailStyledXlsx({
          rows,
          beginDate: this.queryParams.beginDate || '',
          endDate: this.queryParams.endDate || this.queryParams.beginDate || '',
          fileName: `出退库明细表${dateStr}.xlsx`,
          resolveWay,
        });
      } catch (e) {
        console.error(e);
        this.$message && this.$message.error('导出失败，请稍后重试');
      } finally {
        this.loading = false;
      }
    },
    /** 出退库明细简表（按供应商）：段内耗材/试剂拆分，文末供应商×分类合计 + 总计 */
    async handleExportSupplierSimple() {
      const requestParams = this.buildCTKExportRequestParams();
      this.loading = true;
      try {
        const response = await listCTKWarehouse(requestParams);
        const rows = response.rows || [];
        if (!rows.length) {
          this.$message && this.$message.warning('暂无数据可导出');
          return;
        }
        const now = new Date();
        const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
        await exportCTKWarehouseDetailSupplierSimpleXlsx({
          rows,
          beginDate: this.queryParams.beginDate || '',
          endDate: this.queryParams.endDate || this.queryParams.beginDate || '',
          fileName: `出退库明细_供方名称规格单价_${dateStr}.xlsx`,
        });
      } catch (e) {
        console.error(e);
        this.$message && this.$message.error('导出失败，请稍后重试');
      } finally {
        this.loading = false;
      }
    },
    /** 整体导出：POST /warehouse/rthWarehouse/exportCTKOverall，与后端枣强样式单表一致 */
    handleExportOverall() {
      const queryParams = this.buildListQueryParams();
      delete queryParams.pageNum;
      delete queryParams.pageSize;
      Object.keys(queryParams).forEach(key => {
        if (queryParams[key] === '') {
          queryParams[key] = null;
        }
      });
      const b = queryParams.beginDate || '';
      const e = (queryParams.endDate && String(queryParams.endDate).length >= 10)
        ? String(queryParams.endDate).substring(0, 10)
        : (queryParams.endDate || '');
      this.download('warehouse/rthWarehouse/exportCTKOverall', queryParams,
        `出退库明细_统计时间${b}至${e}_${new Date().getTime()}.xlsx`);
    },
    /** 分页大小改变 */
    handleSizeChange(val) {
      this.queryParams.pageSize = val;
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 当前页改变 */
    handleCurrentChange(val) {
      this.queryParams.pageNum = val;
      this.getList();
    },
  }
};
</script>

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

/* 查询条件样式 */
.query-row-left {
  margin-bottom: 2px;
}

.query-item-inline {
  display: inline-block;
  margin-right: 16px;
  margin-bottom: 2px;
}

.query-item-inline .el-form-item__label {
  width: 80px !important;
}

.query-item-inline .el-form-item {
  margin-bottom: 0;
}

.query-select-wrapper {
  width: 180px;
}

.more-search-item >>> .el-form-item__content {
  line-height: 32px;
  max-width: 100%;
}
.more-search-row {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 8px;
}
.more-search-row--multi {
  flex-wrap: wrap;
  align-items: center;
  max-width: 100%;
}
.more-search-dynamic-field {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 6px;
  height: 32px;
}
.more-search-field-label {
  color: #606266;
  font-size: 12px;
  line-height: 32px;
  white-space: nowrap;
  flex-shrink: 0;
}
.more-search-label {
  color: #606266;
  font-size: 12px;
  line-height: 32px;
  white-space: nowrap;
}
.more-search-type {
  min-width: 148px;
  width: 148px;
  max-width: 148px;
}
.more-search-input {
  width: 200px;
}
.more-search-input--dynamic {
  width: 180px;
}
.category-multi-wrap {
  width: 158px !important;
  max-width: 158px;
}
.category-multi-wrap >>> .el-select {
  width: 100%;
  max-width: 100%;
}
.more-search-warehouse-wrap {
  width: 210px;
}
.more-search-warehouse-wrap >>> .el-select {
  width: 100%;
}

.query-row-second {
  margin-top: 0;
  margin-bottom: 0;
}

.query-row-second .el-form-item {
  white-space: nowrap;
  margin-bottom: 0;
}

.query-row-second .el-form-item .el-form-item__content {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}

/* 第二行：固定条件 + 搜索/重置，与耗材产品维护底行一致 */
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

/* 第一行：固定供应商 + 更多检索动态字段；与底行留 8px */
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

.query-item-date-range .query-date-start,
.query-item-date-range .query-date-end {
  width: 138px;
}

/* 财务/库房分类多选：与日期框同宽；标签单行不撑高 */
.ctk-category-multi.more-search-select-wrap {
  width: 138px !important;
  min-width: 138px !important;
  max-width: 138px !important;
  height: 32px !important;
  overflow: hidden;
}
.ctk-category-multi >>> .el-select,
.ctk-category-multi >>> .el-select .el-input {
  width: 100% !important;
  height: 32px !important;
  min-height: 32px !important;
}
.ctk-category-multi >>> .el-select--multiple .el-select__tags {
  display: flex !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  overflow: hidden !important;
  max-width: calc(100% - 28px) !important;
  white-space: nowrap !important;
}
.ctk-category-multi >>> .el-select--multiple .el-tag {
  max-width: 72px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex-shrink: 1;
  height: 20px !important;
  line-height: 18px !important;
  margin: 2px 0 2px 4px !important;
}
.ctk-category-multi >>> .el-select--multiple .el-input__inner {
  height: 32px !important;
  min-height: 32px !important;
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

.query-row-third {
  margin-bottom: 2px;
}

.query-row-third .el-form-item {
  margin-bottom: 0;
}
.query-row-third-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  overflow: visible;
  width: 100%;
  gap: 4px;
  padding-bottom: 2px;
}
.query-row-third-inner .el-form-item {
  flex: 0 0 auto;
  margin-bottom: 0 !important;
  margin-right: 8px;
  white-space: nowrap;
}
@media (min-width: 1680px) {
  .query-row-third-inner {
    flex-wrap: nowrap;
    overflow-x: auto;
    overflow-y: hidden;
  }
}

/* 查询条件容器框样式：由外层 inventory-query-page 统一左右 8px，此处占满内容区 */
.form-fields-container {
  margin-bottom: 4px;
  margin-top: 0;
  margin-left: 0;
  margin-right: 0;
  flex: 0 0 auto;
}

/* 工具栏与明细表间距：与「搜索框 ↔ 导出行」一致（4px） */
.ctk-list-toolbar.list-toolbar {
  margin-top: 0 !important;
  margin-bottom: 4px !important;
  flex: 0 0 auto;
}

/* 导出/搜索/重置：与顶部搜索框、底部明细框间距均为 8px */
.button-row-inventory {
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  padding-top: 0 !important;
}

.button-row-inventory-flex {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.button-row-left {
  display: flex;
  align-items: center;
  gap: 10px;
}
.button-row-right {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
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

/* 表内合计行已关闭；全量/当前页合计见下方 pagination-summary */
.table-container ::v-deep .ctk-detail-main-table .el-table__body-wrapper {
  padding-bottom: 0;
  overflow-x: auto !important;
  overflow-y: auto !important;
  overscroll-behavior: contain;
}

/* 勿设 scrollbar-width/color：Chrome 会改走标准滚动条并忽略 ::-webkit-scrollbar 粗细 */
.table-container ::v-deep .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
.table-container ::v-deep .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
.table-container ::v-deep .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical {
  width: 8px !important;
}

.table-container ::v-deep .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

.table-container ::v-deep .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  min-width: 2px !important;
  min-height: 4px !important;
  background-clip: padding-box;
  border: 2px solid transparent;
}

.table-container ::v-deep .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
}

.table-container ::v-deep .ctk-detail-main-table .el-table__body td,
.table-container ::v-deep .ctk-detail-main-table .el-table__body td .cell {
  transition: none !important;
}

/* 列间距与库存明细一致：左右 6px，上下 0 */
.table-container ::v-deep .el-table th.el-table__cell {
  padding: 0 6px !important;
}

.table-container ::v-deep .el-table td.el-table__cell {
  padding: 0 6px !important;
}

.table-container ::v-deep .el-table thead th.el-table__cell > .cell,
.table-container ::v-deep .el-table tbody td.el-table__cell > .cell {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 20px;
  word-break: normal;
}

.table-container ::v-deep .el-table .cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
}

/* 指定列：表头居中，明细靠左 */
.table-container ::v-deep .el-table th.ctk-col-left .cell {
  text-align: center !important;
  justify-content: center !important;
}
.table-container ::v-deep .el-table td.ctk-col-left .cell {
  text-align: left !important;
  justify-content: flex-start !important;
}

/* 序号列：表头与单元格内容居中 */
.table-container ::v-deep .el-table th.col-serial-center .cell,
.table-container ::v-deep .el-table td.col-serial-center .cell {
  text-align: center !important;
  justify-content: center;
}

.table-container ::v-deep .col-serial-center-text {
  display: block;
  width: 100%;
  text-align: center;
}

/* 计费、集采列：是/否标签居中 */
.table-container ::v-deep .el-table th.col-yn-center .cell,
.table-container ::v-deep .el-table td.col-yn-center .cell {
  text-align: center !important;
  justify-content: center;
}
</style>

<style>
/* 取消内层 app-container 的左右 padding；高度由外层 flex 分配，勿再套 100vh
 * 注意：根节点不要写 display:!important，否则会盖掉 v-show 的 display:none，导致多页签叠在一起 */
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

/* 本页「更多检索」多选：刚好放下标签+折叠数（覆盖 list-page 190px） */
.ctk-detail-out-query .ctk-list-toolbar .toolbar-more-search .more-search-type,
.ctk-detail-out-query .ctk-list-toolbar .toolbar-more-search .more-search-type.el-select,
.ctk-detail-out-query .ctk-list-toolbar .toolbar-more-search .el-select {
  width: 148px !important;
  min-width: 148px !important;
  max-width: 148px !important;
}
.ctk-detail-out-query .ctk-list-toolbar .toolbar-more-search .el-select > .el-input,
.ctk-detail-out-query .ctk-list-toolbar .toolbar-more-search .el-select .el-input__inner {
  width: 148px !important;
  max-width: 148px !important;
}
.ctk-detail-out-query .ctk-list-toolbar .toolbar-more-search .el-select-dropdown {
  min-width: 148px !important;
}

/* 分页行：合计左、翻页右同一行，完整显示不被裁切 */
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
html body .app-container.first-inventory-page .pagination-wrapper .pagination-summary .summary-amt,
.first-inventory-page .pagination-wrapper .pagination-summary .summary-amt {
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

/* 财务/库房分类多选宽度与单行标签（非 scoped，覆盖全局） */
.first-inventory-page .ctk-category-multi.more-search-select-wrap {
  width: 138px !important;
  min-width: 138px !important;
  max-width: 138px !important;
  height: 32px !important;
  overflow: hidden !important;
}
.first-inventory-page .ctk-category-multi .el-select,
.first-inventory-page .ctk-category-multi .el-select .el-input {
  width: 100% !important;
  height: 32px !important;
  min-height: 32px !important;
}
.first-inventory-page .ctk-category-multi .el-select--multiple .el-select__tags {
  display: flex !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  overflow: hidden !important;
  max-width: calc(100% - 28px) !important;
}
.first-inventory-page .ctk-category-multi .el-select--multiple .el-tag {
  max-width: 72px !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  height: 20px !important;
  line-height: 18px !important;
}
.first-inventory-page .ctk-category-multi .el-select--multiple .el-input__inner {
  height: 32px !important;
  min-height: 32px !important;
}

/* 列表「计费」「集采」列：是/否按钮式展示（与耗材档案一致） */
.material-yn-btn {
  display: inline-block;
  min-width: 36px;
  padding: 2px 10px;
  border-radius: 4px;
  font-size: 12px;
  line-height: 20px;
  text-align: center;
  color: #fff;
  cursor: default;
  user-select: none;
  box-sizing: border-box;
}
.material-yn-btn--yes {
  background-color: #409eff;
}
.material-yn-btn--no {
  background-color: #909399;
}

/* 出/退库明细表：表头/行高/列间距对齐库存明细；勾选列轻量 sticky */
.first-inventory-page .ctk-detail-main-table .el-table__header-wrapper th,
.first-inventory-page .ctk-detail-main-table .el-table__header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 700 !important;
  letter-spacing: 0.02em;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
}
.first-inventory-page .ctk-detail-main-table .el-table__header th.gutter {
  background-color: #f1f5f9 !important;
}
.first-inventory-page .ctk-detail-main-table .el-table__header-wrapper th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 20px !important;
  box-sizing: border-box !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  font-weight: 700 !important;
}
/* 明细行高与表头一致（42px） */
.first-inventory-page .ctk-detail-main-table .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
  overflow: hidden !important;
}
/* flex 居中时必须限制溢出，否则长文本会盖住右侧列 */
.first-inventory-page .ctk-detail-main-table .el-table__body td.el-table__cell > .cell {
  height: 42px !important;
  line-height: 20px !important;
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  min-width: 0 !important;
  max-width: 100% !important;
}
.first-inventory-page .ctk-detail-main-table .el-table__body td.el-table__cell > .cell > * {
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  min-width: 0 !important;
  max-width: 100% !important;
}

/* 产品名称/单价/数量/金额 表头 #513AEF */
html body .app-container.first-inventory-page .ctk-detail-main-table.el-table th.list-th-accent,
html body .app-container.first-inventory-page .ctk-detail-main-table.el-table th.list-th-accent.el-table__cell,
html body .app-container.first-inventory-page .ctk-detail-main-table.el-table th.list-th-accent > .cell,
html body .app-container.first-inventory-page .ctk-detail-main-table .el-table__header-wrapper th.list-th-accent,
html body .app-container.first-inventory-page .ctk-detail-main-table .el-table__header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.first-inventory-page .ctk-detail-main-table .el-table__header-wrapper th.list-th-accent > .cell,
html body .app-container.first-inventory-page .ctk-detail-main-table .el-table__header-wrapper th.list-th-accent .cell,
html body .app-container.first-inventory-page .ctk-detail-main-table .el-table__fixed-header-wrapper th.list-th-accent,
html body .app-container.first-inventory-page .ctk-detail-main-table .el-table__fixed-header-wrapper th.list-th-accent > .cell,
html body .app-container.first-inventory-page .ctk-detail-main-table .el-table__fixed-header-wrapper th.list-th-accent .cell {
  color: #513AEF !important;
}

/* 指定文本列：表头居中、明细靠左 */
.first-inventory-page .ctk-detail-main-table th.ctk-col-left .cell {
  text-align: center !important;
  justify-content: center !important;
}
.first-inventory-page .ctk-detail-main-table td.ctk-col-left .cell {
  text-align: left !important;
  justify-content: flex-start !important;
}

.first-inventory-page .ctk-detail-main-table .el-table__body tr:hover > td {
  background-color: #D6EBFF !important;
}

/* 勾选选中行常驻变色；取消勾选后恢复；不覆盖未选中行的悬停 */
.first-inventory-page .ctk-detail-main-table .el-table__body tr.ctk-row-selected > td {
  background-color: #B8DAFF !important;
}
.first-inventory-page .ctk-detail-main-table .el-table__body tr.ctk-row-selected:hover > td {
  background-color: #A0CBFF !important;
}

/* 勾选列：仅 sticky 定位 + 轻阴影，不强制覆盖斑马纹/悬停背景（减少纵滑重绘） */
.first-inventory-page .ctk-detail-main-table th.ctk-select-col,
.first-inventory-page .ctk-detail-main-table td.ctk-select-col,
.first-inventory-page .ctk-detail-main-table th.el-table-column--selection,
.first-inventory-page .ctk-detail-main-table td.el-table-column--selection {
  position: sticky;
  left: 0;
  z-index: 2;
  box-shadow: 2px 0 0 0 #e2e8f0;
}
.first-inventory-page .ctk-detail-main-table th.ctk-select-col,
.first-inventory-page .ctk-detail-main-table th.el-table-column--selection {
  z-index: 3;
  background-color: #f1f5f9;
}
/* 默认白底，保证横滑时不被后面列透出；悬停交给上面的 tr:hover */
.first-inventory-page .ctk-detail-main-table td.ctk-select-col,
.first-inventory-page .ctk-detail-main-table td.el-table-column--selection {
  background-color: #fff;
}
.first-inventory-page .ctk-detail-main-table .el-table__body tr.el-table__row--striped td.ctk-select-col,
.first-inventory-page .ctk-detail-main-table .el-table__body tr.el-table__row--striped td.el-table-column--selection {
  background-color: #fafafa;
}
.first-inventory-page .ctk-detail-main-table .el-table__body tr:hover > td.ctk-select-col,
.first-inventory-page .ctk-detail-main-table .el-table__body tr:hover > td.el-table-column--selection {
  background-color: #D6EBFF;
}
.first-inventory-page .ctk-detail-main-table .el-table__body tr.ctk-row-selected > td.ctk-select-col,
.first-inventory-page .ctk-detail-main-table .el-table__body tr.ctk-row-selected > td.el-table-column--selection {
  background-color: #B8DAFF;
}
.first-inventory-page .ctk-detail-main-table .el-table__body tr.ctk-row-selected:hover > td.ctk-select-col,
.first-inventory-page .ctk-detail-main-table .el-table__body tr.ctk-row-selected:hover > td.el-table-column--selection {
  background-color: #A0CBFF;
}
.first-inventory-page .ctk-detail-main-table td.ctk-select-col .cell,
.first-inventory-page .ctk-detail-main-table td.el-table-column--selection .cell,
.first-inventory-page .ctk-detail-main-table th.ctk-select-col .cell,
.first-inventory-page .ctk-detail-main-table th.el-table-column--selection .cell {
  text-align: center !important;
  justify-content: center !important;
  background: transparent;
}

/* 横向滚动条：与耗材产品维护一致（高 12px / 宽 8px） */
.first-inventory-page .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
.first-inventory-page .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical {
  width: 8px !important;
}
.first-inventory-page .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
.first-inventory-page .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  min-width: 2px !important;
  min-height: 4px !important;
  background-clip: padding-box;
  border: 2px solid transparent;
}
.first-inventory-page .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
}
.first-inventory-page .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}
</style>
