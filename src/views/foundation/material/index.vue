<template>
  <div class="app-container list-page material-page-container" :class="{ 'is-modal-open': open || upload.open }">
    <div class="query-container">
      <div class="form-fields-container list-query-panel">
        <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch" class="query-form">
          <!-- 上方可换行堆叠：供应商 + 更多检索字段；启用行始终在最底 -->
          <div class="material-query-top-fields">
            <div class="more-search-dynamic-field more-search-field--select material-query-supplier">
              <div class="query-select-wrapper more-search-select-wrap">
                <SelectSupplier v-model="queryParams.supplierId" />
              </div>
            </div>
            <div
              v-for="t in moreSearchTypes"
              :key="t"
              class="more-search-dynamic-field"
              :class="moreSearchFieldClass(t)"
            >
              <template v-if="t === 'factory'">
                <div class="query-select-wrapper more-search-select-wrap">
                  <SelectFactory v-model="queryParams.factoryId" placeholder="生产厂家" />
                </div>
              </template>
              <template v-else-if="t === 'storeroomIds'">
                <div class="query-select-wrapper more-search-select-wrap query-select-multi-form">
                  <SelectWarehouseCategory v-model="queryParams.storeroomIds" :multiple="true" placeholder="库房分类" style="width: 100%"/>
                </div>
              </template>
              <template v-else-if="t === 'financeCategoryIds'">
                <div class="query-select-wrapper more-search-select-wrap query-select-multi-form">
                  <SelectFinanceCategory v-model="queryParams.financeCategoryIds" :multiple="true" placeholder="财务分类" style="width: 100%"/>
                </div>
              </template>
              <template v-else-if="t === 'materialCategoryIds'">
                <div class="query-select-wrapper more-search-select-wrap query-select-multi-form">
                  <SelectMaterialCategory v-model="queryParams.materialCategoryIds" :multiple="true" placeholder="材料类别" style="width: 100%"/>
                </div>
              </template>
              <template v-else-if="t === 'locationId'">
                <div class="query-select-wrapper more-search-select-wrap">
                  <SelectLocation v-model="queryParams.locationId"/>
                </div>
              </template>
              <template v-else-if="t === 'isProcure' || t === 'isFollow' || t === 'isBilling'">
                <el-select v-model="queryParams[t]" :placeholder="moreSearchTypeLabel(t)" class="more-search-short-select" clearable>
                  <el-option
                    v-for="dict in dict.type.is_yes_no"
                    :key="dict.value"
                    :label="dict.label"
                    :value="dict.value"
                  />
                </el-select>
              </template>
              <template v-else-if="t === 'hisBindStatus'">
                <el-select v-model="queryParams.hisBindStatus" placeholder="对照" class="more-search-short-select" clearable>
                  <el-option label="已对照" value="1" />
                  <el-option label="未对照" value="0" />
                </el-select>
              </template>
              <el-input
                v-else
                v-model="queryParams[t]"
                :placeholder="moreSearchPlaceholderFor(t)"
                clearable
                class="more-search-input more-search-input--dynamic"
                @input="normalizeQueryTextField(t)"
                @blur="onMoreSearchInputBlur(t)"
                @keyup.enter.native="handleQuery"
              />
            </div>
          </div>
          <!-- 仅用于读写「更多检索」本地默认，界面不展示 -->
          <more-search-bar
            ref="moreSearchBar"
            class="material-more-search-bar--hidden"
            v-model="moreSearchTypes"
            :options="moreSearchOptions"
            :storage-key="moreSearchStorageKey"
            :default-types="builtInMoreSearchDefaults"
            :auto-load="false"
            :show-picker="false"
            :show-save="false"
            :show-search-actions="false"
            @change="onMoreSearchTypesChange"
            @search="handleQuery"
            @reset="resetQuery"
          />
          <div class="material-fixed-query-row material-query-bottom-row">
            <div class="more-search-dynamic-field more-search-field--short">
              <el-select v-model="queryParams.isUse" placeholder="启用状态" class="more-search-short-select" clearable>
                <el-option
                  v-for="dict in dict.type.is_use_status"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </el-select>
            </div>
            <div class="more-search-dynamic-field more-search-field--date">
              <el-date-picker
                v-model="queryParams.beginDate"
                type="date"
                value-format="yyyy-MM-dd"
                format="yyyy-MM-dd"
                placeholder="起始日期"
                clearable
                class="query-date-picker"
                @blur="onQueryDateBlur('beginDate', $event)"
                @change="onQueryDateChange('beginDate', $event)"
                @keyup.enter.native="onQueryDateEnter('beginDate', $event)"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="queryParams.endDate"
                type="date"
                value-format="yyyy-MM-dd"
                format="yyyy-MM-dd"
                placeholder="截止日期"
                clearable
                class="query-date-picker"
                @blur="onQueryDateBlur('endDate', $event)"
                @change="onQueryDateChange('endDate', $event)"
                @keyup.enter.native="onQueryDateEnter('endDate', $event)"
              />
            </div>
            <div class="more-search-dynamic-field more-search-field--short">
              <el-select v-model="queryParams.isGz" placeholder="高值" class="more-search-short-select" clearable>
                <el-option
                  v-for="dict in dict.type.is_yes_no"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </el-select>
            </div>
            <div class="material-fixed-query-actions query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </div>
        </el-form>
      </div>
    </div>
    <el-row :gutter="0" class="mb8 list-toolbar material-toolbar-row">
      <!-- 左侧：业务操作 -->
      <div class="list-toolbar-left material-toolbar-left">
        <el-button
          v-if="!isZqTcmTenant"
          type="primary"
          size="small"
          icon="el-icon-plus"
          class="spd-btn spd-btn--primary"
          @click="handleAdd"
          v-hasPermi="['foundation:material:add']"
        >新增</el-button>
        <el-button
          type="success"
          size="small"
          icon="el-icon-edit"
          class="spd-btn"
          :disabled="single"
          @click="handleUpdate"
          v-hasPermi="['foundation:material:edit']"
        >修改</el-button>
        <el-button
          type="warning"
          size="small"
          icon="el-icon-download"
          class="spd-btn"
          @click="handleExport"
          v-hasPermi="['foundation:material:export']"
        >导出</el-button>
        <msun-his-sync-button
          class="material-his-sync"
          sync-type="materials"
          label="HIS耗材同步"
          :inline="true"
          :refresh="getList"
        />
      </div>

      <!-- 右侧：更多检索 + 保存默认 + 更多操作 + 工具图标 -->
      <div class="list-toolbar-right material-toolbar-right">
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
            :popper-append-to-body="true"
            no-data-text="无法选择"
            no-match-text="无法选择"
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
          class="spd-btn spd-btn--success more-search-save-btn"
          @click="saveMoreSearchDefaults"
        >保存查询条件</el-button>
        <el-dropdown trigger="click" class="material-more-ops" @command="handleMoreOpsCommand">
          <el-button type="warning" size="small" class="spd-btn spd-btn--warning">
            更多操作<i class="el-icon-arrow-down el-icon--right"></i>
          </el-button>
          <el-dropdown-menu slot="dropdown" class="material-more-ops-menu">
            <el-dropdown-item
              v-if="!isZqTcmTenant"
              command="batchUpdate"
              v-hasPermi="['foundation:material:edit']"
            >批量修改</el-dropdown-item>
            <el-dropdown-item
              command="updateReferred"
              :disabled="multiple"
              v-hasPermi="['foundation:material:updateReferred']"
            >更新简码</el-dropdown-item>
            <el-dropdown-item
              command="batchDelete"
              :disabled="multiple"
              class="material-dropdown-item--danger"
              v-hasPermi="['foundation:material:remove']"
            >批量删除</el-dropdown-item>
            <el-dropdown-item
              command="chargeItem"
              v-hasPermi="['foundation:chargeItem:query','foundation:material:query']"
            >收费项目维护</el-dropdown-item>
            <el-dropdown-item
              v-if="!isZqTcmTenant"
              command="importAdd"
              v-hasPermi="['foundation:material:import']"
            >新增导入</el-dropdown-item>
            <el-dropdown-item
              v-if="!isZqTcmTenant"
              command="importUpdate"
              v-hasPermi="['foundation:material:import']"
            >更新导入</el-dropdown-item>
            <el-dropdown-item
              command="syncGzToChargeItem"
              v-hasPermi="['foundation:material:edit','foundation:chargeItem:edit']"
            >同步高低值到收费项目</el-dropdown-item>
            <el-dropdown-item
              command="pushArchive"
              :disabled="!queryParams.supplierId"
              v-hasPermi="['foundation:material:push']"
            >推送档案</el-dropdown-item>
          </el-dropdown-menu>
        </el-dropdown>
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

      <div class="material-table-panel" ref="tablePanel">
      <el-table
        ref="materialTable"
        class="material-main-table"
        :key="'material-table-' + tableColumnEpoch"
        :class="{ 'material-main-table--heavy': !materialTableLightMode }"
        v-loading="loading"
        :data="materialList"
        :row-key="getMaterialRowKey"
        :row-class-name="materialRowClassName"
        @selection-change="handleSelectionChange"
        @sort-change="handleSortChange"
        @row-dblclick="onMaterialRowDblclick"
        :height="mainTableHeight"
        border
        :stripe="materialTableLightMode"
      >
      <el-table-column type="selection" width="55" align="center" :reserve-selection="true" class-name="material-col-center material-select-col" />
      <el-table-column type="index" label="序号" align="center" header-align="center" width="50" key="index" :show-overflow-tooltip="materialTableLightMode" resizable class-name="material-col-center material-index-col">
        <template slot-scope="scope">
          {{ (queryParams.pageNum - 1) * queryParams.pageSize + scope.$index + 1 }}
        </template>
      </el-table-column>
      <template v-for="item in tableColumnItems">
        <el-table-column
          v-if="Number(item.col.key) === 0"
          :key="'tc-' + tableColumnEpoch + '-0'"
          label="启用"
          align="center"
          header-align="center"
          prop="isUse"
          :show-overflow-tooltip="materialTableLightMode"
          resizable
          :class-name="materialColClassName(item.col, 'material-col-center')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span
              class="material-yn-btn"
              :class="isMaterialYesValue(scope.row.isUse) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ isMaterialYesValue(scope.row.isUse) ? '是' : '否' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 1"
          :key="'tc-' + tableColumnEpoch + '-1'"
          label="计费"
          align="center"
          header-align="center"
          prop="isBilling"
          :show-overflow-tooltip="materialTableLightMode"
          resizable
          :class-name="materialColClassName(item.col, 'material-col-center')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span
              class="material-yn-btn"
              :class="isMaterialYesValue(scope.row.isBilling) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ isMaterialYesValue(scope.row.isBilling) ? '是' : '否' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 2"
          :key="'tc-' + tableColumnEpoch + '-2'"
          label="产品编码"
          align="center"
          prop="code"
          resizable
          :class-name="materialColClassName(item.col, 'material-top-cell cell-pad-tight')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <div
              class="material-cell-top-left material-code-link link-type"
              :title="scope.row.code || ''"
              @click.stop="handleView(scope.row)"
            >{{ scope.row.code }}</div>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 3"
          :key="'tc-' + tableColumnEpoch + '-3'"
          label="产品名称"
          align="center"
          prop="name"
          resizable
          :class-name="materialColClassName(item.col, 'material-name-col cell-pad-tight')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <div class="material-cell-body-left" :title="scope.row.name || ''">{{ scope.row.name }}</div>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 4"
          :key="'tc-' + tableColumnEpoch + '-4'"
          label="规格"
          align="center"
          prop="speci"
          resizable
          :class-name="materialColClassName(item.col, 'material-speci-col cell-pad-tight')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <div class="material-cell-body-left" :title="scope.row.speci || ''">{{ scope.row.speci }}</div>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 5"
          :key="'tc-' + tableColumnEpoch + '-5'"
          label="单位"
          align="center"
          header-align="center"
          prop="fdUnit.unitName"
          :show-overflow-tooltip="materialTableLightMode"
          resizable
          :class-name="materialColClassName(item.col, 'material-col-center cell-pad-tight')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 6"
          :key="'tc-' + tableColumnEpoch + '-6'"
          label="价格"
          align="center"
          prop="price"
          resizable
          :class-name="materialColClassName(item.col, 'material-price-cell cell-pad-tight')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <div class="material-cell-price-right" :title="String(formatPrice4(scope.row.price) || '')">{{ formatPrice4(scope.row.price) }}</div>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 7"
          :key="'tc-' + tableColumnEpoch + '-7'"
          label="生产厂家"
          align="center"
          prop="fdFactory.factoryName"
          resizable
          :class-name="materialColClassName(item.col, 'material-factory-col material-top-cell')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <div class="material-cell-body-left" :title="(scope.row.fdFactory && scope.row.fdFactory.factoryName) ? scope.row.fdFactory.factoryName : ''">{{ scope.row.fdFactory && scope.row.fdFactory.factoryName ? scope.row.fdFactory.factoryName : '' }}</div>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 8"
          :key="'tc-' + tableColumnEpoch + '-8'"
          label="供应商"
          align="center"
          prop="supplier.name"
          resizable
          :class-name="materialColClassName(item.col, 'material-supplier-col material-top-cell')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <div class="material-cell-body-left" :title="(scope.row.supplier && scope.row.supplier.name) ? scope.row.supplier.name : ''">{{ scope.row.supplier && scope.row.supplier.name ? scope.row.supplier.name : '' }}</div>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 9"
          :key="'tc-' + tableColumnEpoch + '-9'"
          label="库房分类"
          align="center"
          prop="fdWarehouseCategory.warehouseCategoryName"
          :show-overflow-tooltip="materialTableLightMode"
          resizable
          :class-name="materialColClassName(item.col)"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 10"
          :key="'tc-' + tableColumnEpoch + '-10'"
          label="材料类别"
          align="center"
          prop="fdMaterialCategory.materialCategoryName"
          resizable
          :class-name="materialColClassName(item.col, 'material-top-cell cell-pad-tight')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <div class="material-cell-top-left" :title="(scope.row.fdMaterialCategory && scope.row.fdMaterialCategory.materialCategoryName) ? scope.row.fdMaterialCategory.materialCategoryName : ''">
              {{ scope.row.fdMaterialCategory && scope.row.fdMaterialCategory.materialCategoryName ? scope.row.fdMaterialCategory.materialCategoryName : '' }}
            </div>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 11"
          :key="'tc-' + tableColumnEpoch + '-11'"
          label="财务分类"
          align="center"
          prop="fdFinanceCategory.financeCategoryName"
          resizable
          :class-name="materialColClassName(item.col, 'material-top-cell cell-pad-tight')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <div class="material-cell-top-left" :title="(scope.row.fdFinanceCategory && scope.row.fdFinanceCategory.financeCategoryName) ? scope.row.fdFinanceCategory.financeCategoryName : ''">
              {{ scope.row.fdFinanceCategory && scope.row.fdFinanceCategory.financeCategoryName ? scope.row.fdFinanceCategory.financeCategoryName : '' }}
            </div>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 12"
          :key="'tc-' + tableColumnEpoch + '-12'"
          label="注册证号"
          align="center"
          prop="registerNo"
          resizable
          :class-name="materialColClassName(item.col, 'material-top-cell cell-pad-tight')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <div class="material-cell-top-left" :title="scope.row.registerNo || ''">{{ scope.row.registerNo }}</div>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 13"
          :key="'tc-' + tableColumnEpoch + '-13'"
          label="医保编码"
          align="center"
          prop="medicalNo"
          resizable
          :class-name="materialColClassName(item.col, 'material-medical-no-col cell-pad-tight')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <div class="material-cell-body-left" :title="scope.row.medicalNo || ''">{{ scope.row.medicalNo }}</div>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 14"
          :key="'tc-' + tableColumnEpoch + '-14'"
          label="型号"
          align="center"
          prop="model"
          resizable
          :class-name="materialColClassName(item.col, 'material-top-cell cell-pad-tight')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <div class="material-cell-top-left" :title="scope.row.model || ''">{{ scope.row.model }}</div>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 15"
          :key="'tc-' + tableColumnEpoch + '-15'"
          label="储存方式"
          align="center"
          prop="isWay"
          :show-overflow-tooltip="materialTableLightMode"
          resizable
          :class-name="materialColClassName(item.col)"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ formatStorageWay(scope.row.isWay) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 16"
          :key="'tc-' + tableColumnEpoch + '-16'"
          label="货位"
          align="center"
          prop="fdLocation.locationName"
          :show-overflow-tooltip="materialTableLightMode"
          resizable
          :class-name="materialColClassName(item.col)"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.fdLocation && scope.row.fdLocation.locationName">{{ scope.row.fdLocation.locationName }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 17"
          :key="'tc-' + tableColumnEpoch + '-17'"
          label="高值"
          align="center"
          header-align="center"
          prop="isGz"
          :show-overflow-tooltip="materialTableLightMode"
          resizable
          :class-name="materialColClassName(item.col, 'material-col-center')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span
              class="material-yn-btn"
              :class="isMaterialYesValue(scope.row.isGz) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ isMaterialYesValue(scope.row.isGz) ? '是' : '否' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 18"
          :key="'tc-' + tableColumnEpoch + '-18'"
          label="跟台"
          align="center"
          header-align="center"
          prop="isFollow"
          :show-overflow-tooltip="materialTableLightMode"
          resizable
          :class-name="materialColClassName(item.col, 'material-col-center')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span
              class="material-yn-btn"
              :class="isMaterialYesValue(scope.row.isFollow) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ isMaterialYesValue(scope.row.isFollow) ? '是' : '否' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 19"
          :key="'tc-' + tableColumnEpoch + '-19'"
          label="集采"
          align="center"
          header-align="center"
          prop="isProcure"
          :show-overflow-tooltip="materialTableLightMode"
          resizable
          :class-name="materialColClassName(item.col, 'material-col-center')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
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
          v-else-if="Number(item.col.key) === 20"
          :key="'tc-' + tableColumnEpoch + '-20'"
          label="集采类型"
          align="center"
          prop="fdJcType.name"
          :show-overflow-tooltip="materialTableLightMode"
          resizable
          :class-name="materialColClassName(item.col)"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.fdJcType && scope.row.fdJcType.name">{{ scope.row.fdJcType.name }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 21"
          :key="'tc-' + tableColumnEpoch + '-21'"
          label="品牌"
          align="center"
          prop="brand"
          :show-overflow-tooltip="materialTableLightMode"
          resizable
          :class-name="materialColClassName(item.col)"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 22"
          :key="'tc-' + tableColumnEpoch + '-22'"
          label="创建日期"
          align="center"
          prop="createTime"
          :show-overflow-tooltip="materialTableLightMode"
          resizable
          :class-name="materialColClassName(item.col)"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d}') }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 23"
          :key="'tc-' + tableColumnEpoch + '-23'"
          label="收费编码"
          align="center"
          prop="hisChargeItemId"
          resizable
          :class-name="materialColClassName(item.col, 'material-top-cell cell-pad-tight')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <div class="material-cell-top-left" :title="scope.row.hisChargeItemId || ''">{{ scope.row.hisChargeItemId }}</div>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 24"
          :key="'tc-' + tableColumnEpoch + '-24'"
          label="收费名称"
          align="center"
          prop="hisChargeItemName"
          :show-overflow-tooltip="materialTableLightMode"
          resizable
          :class-name="materialColClassName(item.col, 'material-top-cell cell-pad-tight')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <div class="material-cell-top-left" :title="scope.row.hisChargeItemName || ''">{{ scope.row.hisChargeItemName || '--' }}</div>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 25"
          :key="'tc-' + tableColumnEpoch + '-25'"
          label="收费规格"
          align="center"
          prop="hisChargeItemSpeci"
          :show-overflow-tooltip="materialTableLightMode"
          resizable
          :class-name="materialColClassName(item.col, 'material-top-cell cell-pad-tight')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <div class="material-cell-top-left" :title="scope.row.hisChargeItemSpeci || ''">{{ scope.row.hisChargeItemSpeci || '--' }}</div>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 26"
          :key="'tc-' + tableColumnEpoch + '-26'"
          label="收费单价(HIS)"
          align="center"
          prop="hisChargeItemPrice"
          resizable
          :class-name="materialColClassName(item.col, 'material-price-cell cell-pad-tight')"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <div class="material-cell-price-right" :title="String(formatPrice4(scope.row.hisChargeItemPrice) || '')">{{ scope.row.hisChargeItemPrice != null && scope.row.hisChargeItemPrice !== '' ? formatPrice4(scope.row.hisChargeItemPrice) : '--' }}</div>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 27"
          :key="'tc-' + tableColumnEpoch + '-27'"
          label="最小包装数"
          align="center"
          prop="minPackageQty"
          :show-overflow-tooltip="materialTableLightMode"
          resizable
          :class-name="materialColClassName(item.col)"
          :sortable="item.col.sortable ? 'custom' : false"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
      </template>
      <!-- 操作列 sticky（单表）：视觉钉右，悬停/滚动与主列同行 -->
      <el-table-column label="操作" align="center" header-align="center" class-name="material-action-col material-col-center small-padding fixed-width" width="100">
        <template slot-scope="scope">
          <el-dropdown
            trigger="hover"
            :show-timeout="0"
            :hide-timeout="100"
            class="material-row-ops"
            @command="(cmd) => handleRowOpsCommand(cmd, scope.row)"
          >
            <el-button size="small" class="spd-btn spd-btn--secondary material-row-ops-btn">
              操作<i class="el-icon-arrow-down el-icon--right"></i>
            </el-button>
            <el-dropdown-menu slot="dropdown" class="material-row-ops-menu">
              <el-dropdown-item
                v-if="isZqTcmTenant"
                command="hisSync"
                :disabled="hisSyncLoadingId != null && hisSyncLoadingId !== scope.row.id"
                v-hasPermi="['foundation:material:edit']"
              >{{ hisSyncLoadingId === scope.row.id ? '同步中...' : 'HIS同步' }}</el-dropdown-item>
              <el-dropdown-item
                command="copy"
                v-hasPermi="['foundation:material:add']"
              >复制</el-dropdown-item>
              <el-dropdown-item
                command="view"
                v-hasPermi="['foundation:material:query']"
              >查看</el-dropdown-item>
              <el-dropdown-item
                command="edit"
                v-hasPermi="['foundation:material:edit']"
              >修改</el-dropdown-item>
              <el-dropdown-item
                command="delete"
                class="material-dropdown-item--danger"
                v-hasPermi="['foundation:material:remove']"
              >删除</el-dropdown-item>
            </el-dropdown-menu>
          </el-dropdown>
        </template>
      </el-table-column>
    </el-table>
    <div
      class="material-pagination-wrap"
      ref="paginationWrap"
      style="padding: 8px 14px; margin: -22px 0 0 0; box-sizing: border-box;"
    >
    <pagination
      v-show="total>0"
      :total="total"
      :page.sync="queryParams.pageNum"
      :limit.sync="queryParams.pageSize"
      :page-sizes="[10, 20, 30, 50, 100, 200]"
      @pagination="getList"
    />
    </div>
      </div>

    <!-- 方案 A：常驻挂载 + v-show（materialDialogReady 首次打开后保持） -->
    <MaterialEditDialog v-if="materialDialogReady" v-show="open" />
    <MaterialImagePreviewDialog v-if="imagePreviewVisible" />
    <MaterialZoomEditorDialog v-if="zoomEditor.visible" />
    <MaterialImportDialog v-if="upload.open" />
    <MaterialImportPreviewDialog v-if="importPreview.visible" />
    <MaterialMissingFactoryDialog v-if="missingFactoryDialog.visible" />
    <MaterialBatchUpdateDialog v-if="batchUpdateDialog.visible" />
    <MaterialChargeItemDialog v-if="chargeItemDialog.visible" />
  </div>
</template>

<script>
import { listMaterial, getMaterial, delMaterial, addMaterial, updateMaterial, pushMaterialArchive, updateMaterialReferred, batchUpdateMaterial, disableMaterial, enableMaterial, getMaterialStatusLog, getMaterialChangeLog, getMaterialTimeline, validateMaterialImportAdd, importMaterialAddPrepare, importMaterialAddChunk, validateMaterialImportUpdate, importMaterialUpdatePrepare, importMaterialUpdateChunk, createFactoriesForMaterialImport, listHisChargeItem, fetchHisChargeItemMirror, exportHisChargeItem, updateHisChargeItemValueLevel, batchUpdateHisChargeItemValueLevel, syncMaterialValueLevelToHisChargeItem } from "@/api/foundation/material";
import { matchFocus18ByMedicalNo } from "@/api/foundation/focus18";
import {
  exportPreviewRowsToXlsx,
  parseExcelFileToPreviewRows,
  MATERIAL_IMPORT_ADD_REQUIRED_HEADER_PREFIXES,
  MATERIAL_IMPORT_UPDATE_REQUIRED_HEADERS
} from "@/utils/importPreviewExport";
import { runConfiguredTableExport } from "@/utils/tableExportRunner";
import { mapGetters } from "vuex";
import SelectSupplier from '@/components/SelectModel/SelectSupplier';
import SelectFactory from '@/components/SelectModel/SelectFactory';
import SelectFinanceCategory from "@/components/SelectModel/SelectFinanceCategory";
import SelectMaterialCategory from "@/components/SelectModel/SelectMaterialCategory";
import SelectWarehouseCategory from "@/components/SelectModel/SelectWarehouseCategory";
import SelectLocation from "@/components/SelectModel/SelectLocation";
import { getWarehouseCategory } from "@/api/foundation/warehouseCategory";
import { getFinanceCategory } from "@/api/foundation/financeCategory";
import { pinyin } from 'pinyin-pro'
import { getToken } from "@/utils/auth";
import { sanitizeUdiNo } from '@/utils/udi';
import { normalizeCompactDateInput, readDatePickerInputValue, isValidYmd } from '@/utils/compactDateInput';
import MsunHisSyncButton from '@/components/MsunHisSyncButton';
import { syncMsunHisMaterialSingle } from '@/api/foundation/msunHisSync';
import TableColumnSettingDialog from "@/components/TableColumnSettingDialog";
import { createTableColumnSettingsMixin } from "@/mixins/tableColumnSettings";

function createDefaultMaterialColumns() {
  return [
    { key: 0, label: "启用", visible: true, width: 45, align: "center", sortable: false },
    { key: 1, label: "计费", visible: true, width: 45, align: "center", sortable: false },
    { key: 17, label: "高值", visible: true, width: 45, align: "center", sortable: false },
    { key: 19, label: "集采", visible: true, width: 45, align: "center", sortable: false },
    { key: 2, label: "产品编码", visible: true, width: 100, align: "left", sortable: true },
    { key: 3, label: "产品名称", visible: true, width: 210, align: "left", sortable: true },
    { key: 4, label: "规格", visible: true, width: 95, align: "left", sortable: true },
    { key: 5, label: "单位", visible: true, width: 55, align: "center", sortable: true },
    { key: 6, label: "价格", visible: true, width: 70, align: "left", sortable: true },
    { key: 8, label: "供应商", visible: true, width: 185, align: "left", sortable: true },
    { key: 7, label: "生产厂家", visible: true, width: 160, align: "left", sortable: true },
    { key: 9, label: "库房分类", visible: true, width: 100, align: "left", sortable: false },
    { key: 10, label: "材料类别", visible: true, width: 100, align: "left", sortable: false },
    { key: 11, label: "财务分类", visible: true, width: 100, align: "left", sortable: false },
    { key: 12, label: "注册证号", visible: true, width: 190, align: "center", sortable: false },
    { key: 13, label: "医保编码", visible: true, width: 190, align: "center", sortable: false },
    { key: 14, label: "型号", visible: true, width: 200, align: "center", sortable: false },
    { key: 15, label: "储存方式", visible: true, width: 100, align: "center", sortable: false },
    { key: 16, label: "货位", visible: true, width: 120, align: "center", sortable: false },
    { key: 18, label: "跟台", visible: true, width: 80, align: "center", sortable: false },
    { key: 20, label: "集采类型", visible: true, width: 120, align: "center", sortable: false },
    { key: 21, label: "品牌", visible: false, width: 120, align: "center", sortable: false },
    { key: 22, label: "创建日期", visible: true, width: 100, align: "center", sortable: false },
    { key: 23, label: "收费编码", visible: true, width: 150, align: "center", sortable: false },
    { key: 24, label: "收费名称", visible: true, width: 160, align: "center", sortable: false },
    { key: 25, label: "收费规格", visible: true, width: 140, align: "center", sortable: false },
    { key: 26, label: "收费单价(HIS)", visible: true, width: 120, align: "center", sortable: false },
    { key: 27, label: "最小包装数", visible: true, width: 110, align: "center", sortable: false }
  ];
}


export default {
  name: "Material",
  mixins: [
    createTableColumnSettingsMixin({
      createDefaultColumns: createDefaultMaterialColumns,
      configKey: "foundation_material_columns",
      tableRef: "materialTable"
    })
  ],
  dicts: ['is_use_status', 'is_yes_no','way_status','material_level_status', 'register_level_status','risk_level_status','firstaid_level_status','doctor_level_status'],
  components: {
    SelectSupplier,
    SelectFactory,
    SelectFinanceCategory,
    SelectMaterialCategory,
    SelectWarehouseCategory,
    SelectLocation,
    MsunHisSyncButton,
    TableColumnSettingDialog,
    MaterialEditDialog: () => import('./components/MaterialEditDialog'),
    MaterialImagePreviewDialog: () => import('./components/MaterialImagePreviewDialog'),
    MaterialZoomEditorDialog: () => import('./components/MaterialZoomEditorDialog'),
    MaterialImportDialog: () => import('./components/MaterialImportDialog'),
    MaterialImportPreviewDialog: () => import('./components/MaterialImportPreviewDialog'),
    MaterialMissingFactoryDialog: () => import('./components/MaterialMissingFactoryDialog'),
    MaterialBatchUpdateDialog: () => import('./components/MaterialBatchUpdateDialog'),
    MaterialChargeItemDialog: () => import('./components/MaterialChargeItemDialog')
  },
  computed: {
    ...mapGetters(['customerId']),
    isHsThirdTenant() {
      return this.customerId === 'hengsui-third-001';
    },
    isZqTcmTenant() {
      return this.customerId === 'zaoqiang-tcm-001';
    },
    /** 枣强县中医院：编辑已有档案时仅允许改财务分类、生产厂家、供应商、单价 */
    zqTcmLimitedEdit() {
      return this.isZqTcmTenant && this.isEditMode && !!this.form.id;
    },
    isEditMode() {
      return this.dialogMode === 'edit';
    },
    isViewMode() {
      return this.dialogMode === 'view';
    },
    crossPageSelectedCount() {
      return Object.keys(this.selectedRowMap || {}).length;
    },
    chargeItemCrossPageSelectedCount() {
      return Object.keys(this.chargeItemDialog.selectedRowMap || {}).length;
    },
    /** 小分页启用 tooltip/固定列/斑马纹；>=100 条/页关闭以加快滚动与渲染 */
    materialTableLightMode() {
      return Number(this.queryParams.pageSize || 0) < 100;
    },
    moreSearchStorageKey() {
      return 'spd.foundation.material.moreSearchTypes';
    },
    builtInMoreSearchDefaults() {
      // 启用/日期/高值/供应商已固定在顶部检索行，不进更多检索默认
      // 产品编码已并入「产品名称」模糊检索，不再单独作为检索维度
      return ['name', 'speci', 'hisChargeItemId', 'factory'];
    }
  },
  data() {
    return {
      // 遮罩层
      loading: true,
      // 选中数组（当前页同步；跨页完整集合见 selectedRowMap）
      ids: [],
      /** 跨页勾选缓存：key 为 material.id */
      selectedRowMap: {},
      batchUpdateDialog: {
        visible: false,
        loading: false,
        form: {
          storeroomId: null,
          financeCategoryId: null,
          materialCategoryId: null,
          isUse: null,
          isBilling: null,
          isGz: null,
          isFollow: null,
          isProcure: null,
          jcTypeId: null,
          isSunshineProcurement: null
        }
      },
      isDisabled: false,
      // 非单个禁用
      single: true,
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      // 总条数
      total: 0,
      // 耗材产品表格数据
      materialList: [],
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      /** 首次打开后保持挂载，关窗用 v-show，避免反复销毁卡顿 */
      materialDialogReady: false,
      // 弹窗模式：add/edit/view
      dialogMode: 'add',
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        code: undefined,
        name: undefined,
        supplierId: undefined,
        speci: undefined,
        model: undefined,
        price: undefined,
        isGz: '', // 默认全部
        storeroomIds: [],
        materialCategoryIds: [],
        financeCategoryIds: [],
        factoryId: undefined,
        locationId: undefined,
        isFollow: '', // 默认全部
        isProcure: '', // 默认全部
        isBilling: '', // 默认全部
        isUse: '1', // 默认只查已启用；清空可选全部
        udiNo: undefined,
        registerNo: undefined,
        sunshineCode: undefined,
        hisChargeItemId: undefined,
        hisChargeItemName: undefined,
        hisChargeItemSpeci: undefined,
        hisBindStatus: undefined,
        nameSearch: undefined, // 用于名称/编码/首字母综合搜索
        beginDate: undefined,
        endDate: undefined,
        // 新增排最前：按创建时间倒序（同秒再按 id）
        orderByColumn: 'm.createTime',
        isAsc: 'desc',
      },
      /** 更多检索：已选检索维度（多选）；默认从本地缓存/内置默认加载 */
      moreSearchTypes: [],
      moreSearchOptions: [
        { value: 'name', label: '产品名称' },
        { value: 'speci', label: '规格' },
        { value: 'hisChargeItemId', label: '收费编码' },
        { value: 'hisChargeItemName', label: '收费名称' },
        { value: 'hisChargeItemSpeci', label: '收费规格' },
        { value: 'factory', label: '生产厂家' },
        { value: 'udiNo', label: 'UDI' },
        { value: 'registerNo', label: '注册证号' },
        { value: 'sunshineCode', label: '阳采编码' },
        { value: 'isProcure', label: '集采' },
        { value: 'isFollow', label: '跟台' },
        { value: 'isBilling', label: '计费' },
        { value: 'hisBindStatus', label: '对照' },
        { value: 'storeroomIds', label: '库房分类' },
        { value: 'financeCategoryIds', label: '财务分类' },
        { value: 'materialCategoryIds', label: '材料类别' },
        { value: 'locationId', label: '货位' }
      ],
      // 表单参数
      form: {},
      // 编辑时原始启用状态，用于检测是否变更并要求填写原因
      originalIsUse: null,
      // 启用停用记录、变更记录、时间轴（编辑弹窗内 Tab 使用）
      statusLogList: [],
      changeLogList: [],
      timelineList: [],
      // 表单校验：基本信息区多项必填；单价必填且为有效数字
      rules: {
        code: [
          { validator: (rule, value, callback) => {
            if (!value || !String(value).trim()) {
              callback();
              return;
            }
            listMaterial({ code: value, pageNum: 1, pageSize: 1, includeDisabledInList: true }).then(response => {
              if (response.rows && response.rows.length > 0) {
                const existingMaterial = response.rows[0];
                if (!this.form.id || existingMaterial.id !== this.form.id) {
                  callback(new Error('该产品编码已存在，请使用其他编码'));
                } else {
                  callback();
                }
              } else {
                callback();
              }
            }).catch(() => {
              callback();
            });
          }, trigger: "blur" }
        ],
        name: [
          { required: true, message: "产品名称不能为空", trigger: "blur" }
        ],
        supplierId: [
          { required: true, message: "请选择供应商", trigger: "change" }
        ],
        factoryId: [
          { required: true, message: "请选择生产厂家", trigger: "change" }
        ],
        speci: [
          { required: true, message: "规格不能为空", trigger: "blur" },
          { validator: (rule, value, callback) => {
            if (value !== null && value !== undefined && String(value).trim() === '') {
              callback(new Error('规格不能为空'));
            } else {
              callback();
            }
          }, trigger: "blur" }
        ],
        unitId: [
          { required: true, message: "请选择单位", trigger: "change" }
        ],
        storeroomId: [
          { required: true, message: "请选择库房分类", trigger: "change" }
        ],
        financeCategoryId: [
          { required: true, message: "请选择财务分类", trigger: "change" }
        ],
        price: [
          { required: true, message: "单价不能为空", trigger: "blur" },
          { validator: (rule, value, callback) => {
            if (value === '' || value === null || value === undefined) {
              callback();
              return;
            }
            const n = Number(value);
            if (Number.isNaN(n)) {
              callback(new Error('单价请输入有效数字'));
            } else {
              callback();
            }
          }, trigger: "blur" }
        ],
        isUse: [
          { required: true, message: "请选择启用状态", trigger: "change" }
        ],
        minPackageQty: [
          { validator: (rule, value, callback) => {
            if (value === '' || value === null || value === undefined) {
              callback();
              return;
            }
            const n = Number(value);
            if (Number.isNaN(n) || n <= 0) {
              callback(new Error('最小包装数须为大于 0 的数字'));
            } else {
              callback();
            }
          }, trigger: 'blur' }
        ]
      },
      upload: {
        open: false,
        title: "",
        isUploading: false,
        mode: "add",
        pendingFile: null,
        validated: false,
        valid: false,
        totalRows: 0,
        errorCount: 0,
        errors: [],
        validateProgress: 0,
        validateProgressVisible: false,
        validateProgressStatus: undefined,
        validateProgressText: "",
        validateProgressHint: "",
        /** 校验解析 / 确认导入 共用进度弹窗标题 */
        progressTitle: "校验解析进度"
      },
      _materialImportProgressTimer: null,
      _materialImportProgressStartedAt: 0,
      missingFactoryDialog: {
        visible: false,
        loading: false,
        list: [],
        selectedNames: []
      },
      chargeItemValueLevelOptions: [
        { label: '高值', value: '1' },
        { label: '低值', value: '2' }
      ],
      syncGzToChargeItemLoading: false,
      /** 枣强 HIS 单条耗材同步中的行 id */
      hisSyncLoadingId: null,
      chargeItemDialog: {
        visible: false,
        loading: false,
        fetching: false,
        exporting: false,
        batchSaving: false,
        list: [],
        total: 0,
        selectedRowMap: {},
        batchValueLevel: undefined,
        query: {
          pageNum: 1,
          pageSize: 10,
          chargeItemId: undefined,
          itemCode: undefined,
          name: undefined,
          speci: undefined,
          valueLevel: undefined
        }
      },
      importPreview: {
        visible: false,
        title: "导入解析结果",
        rows: [],
        columns: [],
        resultFilter: "all",
        tableKey: "material-import-table"
      },
      // 图片上传配置
      imageUploadUrl: process.env.VUE_APP_BASE_API + "/common/upload",
      imageUploadHeaders: { Authorization: "Bearer " + getToken() },
      imagePreviewVisible: false,
      imagePreviewUrl: '',
      zoomEditor: {
        visible: false,
        prop: '',
        label: '',
        value: ''
      },
      /** 注册证有效期「长期」：点亮后固定为 2099-12-12 */
      periodDateLongTerm: false,
      /** 日期框输入原文（失焦前缓存，避免组件先清空非法格式） */
      periodDateTypedRaw: '',
      // 当前激活的标签页：'form' 表单视图，'image' 图片视图
      activeTab: 'form',
      /** 主列表表格高度（按可视区动态计算，保证翻页完整显示） */
      mainTableHeight: 420,
      toolbarMoreHover: false,
      toolbarMoreCloseTimer: null
    };
  },
  created() {
    // A2：与到货验收一致，先画查询壳，再延后拉列配置与列表
    if (Number(this.queryParams.pageSize || 0) > 200) {
      this.queryParams.pageSize = 200;
    }
    this.moreSearchTypes = this.loadMoreSearchDefaults();
    this.onMoreSearchTypesChange(this.moreSearchTypes);
  },
  mounted() {
    this._materialJustMounted = true;
    this.bindMaterialLayoutObservers();
    this.scheduleMaterialLayoutRefresh();
    this.$nextTick(() => {
      requestAnimationFrame(() => {
        this.loadUserColumnConfig().finally(() => {
          this.getList();
          this.prefetchEditDialog();
        });
      });
    });
  },
  /**
   * keep-alive 切回（方案甲）：保留筛选/勾选缓存。
   * 只复位滚动 + 重算表高；不重建整页/主表，避免顶部被标签栏盖住。
   */
  activated() {
    this.resetMaterialPageShellStyles();
    this.resetMaterialScroll();
    if (this._materialJustMounted) {
      this._materialJustMounted = false;
      return;
    }
    this.scheduleMaterialLayoutRefresh();
  },
  deactivated() {
    this.clearMaterialLayoutRefreshTimers();
  },
  beforeDestroy() {
    this.clearToolbarMoreCloseTimer();
    this.clearMaterialLayoutRefreshTimers();
    this.stopMaterialImportValidateProgress();
    window.removeEventListener('resize', this.onMaterialWindowResize);
    if (this._materialLayoutObserver) {
      this._materialLayoutObserver.disconnect();
      this._materialLayoutObserver = null;
    }
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    total() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    moreSearchTypes: {
      deep: true,
      handler() {
        this.$nextTick(() => this.updateMainTableHeight());
      }
    }
  },
  methods: {
    /** 预热耗材编辑弹窗，避免首开卡住 */
    prefetchEditDialog() {
      const run = () => {
        import('./components/MaterialEditDialog').catch(() => {});
        if (!this.materialDialogReady) {
          this.materialDialogReady = true;
        }
      };
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(() => run(), { timeout: 2000 });
      } else {
        setTimeout(run, 400);
      }
    },

    materialColClassName(col, base) {
      const parts = (base || "").split(" ").filter(Boolean);
      if (col && col.align === "left") {
        parts.push("ctk-col-left");
      }
      return parts.join(" ") || undefined;
    },
    bindMaterialLayoutObservers() {
      window.addEventListener('resize', this.onMaterialWindowResize);
      if (typeof ResizeObserver !== 'undefined') {
        this._materialLayoutObserver = new ResizeObserver(() => {
          this.updateMainTableHeight();
        });
        this.$nextTick(() => {
          if (this.$refs.tablePanel) this._materialLayoutObserver.observe(this.$refs.tablePanel);
        });
      }
    },
    onMaterialWindowResize() {
      this.updateMainTableHeight();
    },
    /** 清除曾用绝对定位写入的内联样式，避免切回后顶部出现大块空白 */
    resetMaterialPageShellStyles() {
      if (!this.$el) return;
      const el = this.$el;
      el.style.position = '';
      el.style.top = '';
      el.style.left = '';
      el.style.right = '';
      el.style.bottom = '';
      el.style.height = '';
      el.style.maxHeight = '';
      el.style.minHeight = '';
      el.style.margin = '';
    },
    /**
     * 切页后 window/body/app-main 可能残留 scrollTop，固定头下内容会「顶进」标签栏。
     * 方案甲：只复位滚动，不改筛选缓存。
     */
    resetMaterialScroll() {
      if (typeof window !== 'undefined') {
        window.scrollTo(0, 0);
      }
      if (typeof document !== 'undefined') {
        if (document.documentElement) document.documentElement.scrollTop = 0;
        if (document.body) document.body.scrollTop = 0;
        const app = document.querySelector('#app');
        if (app) app.scrollTop = 0;
        const wrap = document.querySelector('.app-wrapper');
        if (wrap) wrap.scrollTop = 0;
        const mainContainer = document.querySelector('.main-container');
        if (mainContainer) mainContainer.scrollTop = 0;
      }
      const main = (this.$el && this.$el.closest && this.$el.closest('.app-main'))
        || (typeof document !== 'undefined' && document.querySelector('.app-main'));
      if (main) main.scrollTop = 0;
      if (this.$el) this.$el.scrollTop = 0;
    },
    clearMaterialLayoutRefreshTimers() {
      if (this._materialLayoutRefreshTimers && this._materialLayoutRefreshTimers.length) {
        this._materialLayoutRefreshTimers.forEach((id) => clearTimeout(id));
      }
      this._materialLayoutRefreshTimers = [];
    },
    /**
     * 首次进入 / keep-alive 切回：清除错误内联定位、复位滚动、重算主表高度。
     * 不改页面壳几何（文档流 + calc(100vh-84px)）；不重建 el-table（方案甲）。
     */
    scheduleMaterialLayoutRefresh() {
      this.clearMaterialLayoutRefreshTimers();
      const run = () => {
        this.resetMaterialPageShellStyles();
        this.resetMaterialScroll();
        this.updateMainTableHeight();
      };
      this.$nextTick(() => {
        run();
        requestAnimationFrame(() => {
          run();
          // 覆盖路由 fade-transform（约 500ms）尾帧，防止切回时顶部被盖住
          [50, 120, 300, 560].forEach((ms) => {
            const id = setTimeout(run, ms);
            this._materialLayoutRefreshTimers.push(id);
          });
        });
      });
    },
    /** 按表格卡片剩余高度计算主表高度，预留翻页完整高度，禁止把翻页挤出可视区 */
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel;
      const pagWrap = this.$refs.paginationWrap;
      if (!panel || !panel.getBoundingClientRect) return;
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height;
      if (!panelH) return;
      const pagVisible = this.total > 0;
      // 预留翻页真实高度（至少 48），保证「共 x 条」整行完整可见
      const pagH = pagVisible
        ? Math.max((pagWrap && (pagWrap.offsetHeight || pagWrap.getBoundingClientRect().height)) || 0, 48)
        : 0;
      const height = Math.max(200, Math.floor(panelH - pagH));
      if (Math.abs(this.mainTableHeight - height) >= 2) {
        this.mainTableHeight = height;
      }
      this.$nextTick(() => {
        if (this.$refs.materialTable && this.$refs.materialTable.doLayout) {
          this.$refs.materialTable.doLayout();
        }
        this.$nextTick(() => {
          this.syncMaterialActionSticky();
          requestAnimationFrame(() => this.syncMaterialActionSticky());
        });
      });
    },
    /** 测量纵向滚动条宽度，供操作列表头 sticky 与 gutter 对齐 */
    syncMaterialActionSticky() {
      const table = this.$refs.materialTable;
      const root = table && table.$el;
      if (!root) return;
      const bodyWrap = root.querySelector('.el-table__body-wrapper');
      if (!bodyWrap) return;
      const sw = Math.max(0, bodyWrap.offsetWidth - bodyWrap.clientWidth);
      root.style.setProperty('--material-v-scrollbar', `${sw}px`);
    },

    /**
     * 将「产品名称」输入转为后端筛选参数（不改写输入框本身的值）。
     * 统一走 nameSearch：产品名称、产品编码大小写不敏感模糊匹配（亦含简码等既有扩展字段）。
     */
    deriveNameSearchParams(keyword) {
      if (!keyword || String(keyword).trim() === '') {
        return { name: undefined, nameSearch: undefined };
      }
      return {
        name: undefined,
        nameSearch: String(keyword).trim().toUpperCase()
      };
    },

    /** 构建列表/导出请求参数（不影响输入框显示） */
    buildMaterialQueryParams(includePagination = true) {
      const base = { ...this.queryParams };
      // 未勾选的「更多检索」条件不参与查询
      this.applyMoreSearchToQueryParams(base);
      const strip = (v) => (v == null || v === '' ? v : String(v).replace(/[\s\u3000]+/g, ''));
      base.code = strip(base.code);
      base.name = strip(base.name);
      base.udiNo = strip(base.udiNo);
      base.registerNo = strip(base.registerNo);
      base.sunshineCode = strip(base.sunshineCode);
      base.hisChargeItemId = strip(base.hisChargeItemId);
      base.hisChargeItemName = strip(base.hisChargeItemName);
      base.hisChargeItemSpeci = strip(base.hisChargeItemSpeci);
      base.speci = strip(base.speci);
      const keyword = base.name;
      const derived = this.deriveNameSearchParams(keyword);
      const beginDate = base.beginDate && String(base.beginDate).length === 10 ? `${base.beginDate} 00:00:00` : base.beginDate;
      const endDate = base.endDate && String(base.endDate).length === 10 ? `${base.endDate} 23:59:59` : base.endDate;

      // 产品编码已并入产品名称检索，不再单独传 code
      const merged = {
        ...base,
        code: undefined,
        name: derived.name,
        nameSearch: derived.nameSearch,
        beginDate,
        endDate,
        includeDisabledInList: true
      };
      delete merged.code;

      if (derived.nameSearch) {
        delete merged.name;
        merged.nameSearch = derived.nameSearch;
        merged.orderByColumn = undefined;
        merged.isAsc = undefined;
      } else {
        delete merged.nameSearch;
      }

      if (!includePagination) {
        delete merged.pageNum;
        delete merged.pageSize;
      }
      if (Array.isArray(merged.storeroomIds) && merged.storeroomIds.length === 0) {
        delete merged.storeroomIds;
      }
      if (Array.isArray(merged.financeCategoryIds) && merged.financeCategoryIds.length === 0) {
        delete merged.financeCategoryIds;
      }
      if (Array.isArray(merged.materialCategoryIds) && merged.materialCategoryIds.length === 0) {
        delete merged.materialCategoryIds;
      }
      delete merged.storeroomId;
      delete merged.financeCategoryId;
      delete merged.materialCategoryId;
      return merged;
    },

    /** 表头排序：服务端分页排序 */
    handleSortChange({ prop, order }) {
      const columnMap = {
        code: 'm.code',
        name: 'm.name',
        speci: 'm.speci',
        price: 'm.price',
        'fdUnit.unitName': 'u.unitName',
        'fdFactory.factoryName': 'f.factoryName',
        'supplier.name': 's.name',
      };
      if (!order) {
        this.queryParams.orderByColumn = 'm.createTime';
        this.queryParams.isAsc = 'desc';
      } else {
        this.queryParams.orderByColumn = columnMap[prop] || prop;
        this.queryParams.isAsc = order;
      }
      this.queryParams.pageNum = 1;
      this.clearCrossPageSelection();
      this.getList();
    },
    /** 查询耗材产品列表 */
    getList() {
      this.loading = true;
      if (Number(this.queryParams.pageSize || 0) > 200) {
        this.queryParams.pageSize = 200;
      }
      const pageSize = Number(this.queryParams.pageSize || 0);
      const heavy = pageSize >= 100;
      listMaterial(this.buildMaterialQueryParams(true)).then(response => {
        const rows = response.rows || [];
        this.total = response.total;
        // 冻结行数据，降低 Vue2 对大列表的深层响应式开销（不影响详情：编辑仍走 getMaterial）
        const frozen = heavy
          ? Object.freeze(rows.map((r) => Object.freeze(r)))
          : rows;
        if (heavy) {
          // 先快速画出首屏，再补齐剩余行，避免主线程长时间卡死导致“超时”观感
          const first = Math.min(60, frozen.length);
          this.materialList = Object.freeze(frozen.slice(0, first));
          this.loading = false;
          this.$nextTick(() => {
            requestAnimationFrame(() => {
              if (frozen.length > first) {
                this.materialList = frozen;
              }
              this.$nextTick(() => {
                this.restorePageSelection();
                this.updateMainTableHeight();
              });
            });
          });
        } else {
          this.materialList = frozen;
          this.loading = false;
          this.$nextTick(() => {
            this.restorePageSelection();
            this.updateMainTableHeight();
          });
        }
      }).catch(() => {
        this.loading = false;
      });
    },
    /** 新增/修改/复制保存后刷新列表并回到第一页 */
    refreshListAfterMutation() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    getMaterialRowKey(row) {
      return row && row.id != null ? String(row.id) : null;
    },
    /** 勾选行高亮 class；与悬停样式独立（对齐出/退库查询） */
    materialRowClassName({ row }) {
      const key = this.getMaterialRowKey(row);
      if (key && this.selectedRowMap && this.selectedRowMap[key]) {
        return 'material-row-selected';
      }
      return '';
    },
    /** 双击行（非耗材编码列）：切换勾选与高亮 */
    onMaterialRowDblclick(row, column) {
      if (!row) return;
      const prop = column && column.property;
      const label = column && column.label;
      const type = column && column.type;
      if (type === 'selection' || type === 'index') return;
      if (prop === 'code' || label === '耗材编码' || label === '产品编码') return;
      if (label === '操作' || (column && column.className && String(column.className).indexOf('material-action') !== -1)) return;
      const table = this.$refs.materialTable;
      if (!table || typeof table.toggleRowSelection !== 'function') return;
      const key = this.getMaterialRowKey(row);
      const selected = !!(key && this.selectedRowMap && this.selectedRowMap[key]);
      table.toggleRowSelection(row, !selected);
    },
    getCrossPageSelectedIds() {
      return Object.keys(this.selectedRowMap || {}).map((key) => {
        const n = Number(key);
        return Number.isNaN(n) ? key : n;
      });
    },
    restorePageSelection() {
      const table = this.$refs.materialTable;
      if (!table || !this.materialList || this.materialList.length === 0) {
        return;
      }
      const keys = this.selectedRowMap || {};
      const hasSelected = Object.keys(keys).length > 0;
      if (!hasSelected) {
        return;
      }
      // 大列表勾选恢复放到空闲时段，避免阻塞首屏渲染
      const run = () => {
        this.materialList.forEach((row) => {
          const key = this.getMaterialRowKey(row);
          if (key && keys[key]) {
            table.toggleRowSelection(row, true);
          }
        });
      };
      if (this.materialList.length >= 100 && typeof window !== 'undefined' && window.requestIdleCallback) {
        window.requestIdleCallback(run, { timeout: 500 });
      } else {
        run();
      }
    },
    clearCrossPageSelection() {
      this.selectedRowMap = {};
      this.ids = [];
      this.single = true;
      this.multiple = true;
      const table = this.$refs.materialTable;
      if (table) {
        table.clearSelection();
      }
    },
    syncSelectionStateFromMap() {
      const ids = this.getCrossPageSelectedIds();
      this.ids = ids;
      this.single = ids.length !== 1;
      this.multiple = !ids.length;
    },
    // 取消/关闭/右上角 X：先藏再异步 reset（方案 A）
    cancel() {
      if (!this.open) return;
      this.open = false;
      this.$nextTick(() => {
        requestAnimationFrame(() => {
          this.reset();
        });
      });
    },
    createDefaultForm() {
      return {
        id: null,
        code: null,
        name: null,
        supplierId: null,
        speci: null,
        model: null,
        price: null,
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null,
        isGz: '2', // 默认否
        isBilling: '2', // 默认否
        isFollow: '2', // 默认否
        isMonitor: '2', // 默认否
        isProcure: '2', // 集采（后端字段）
        isCentralizedProcurement: '2', // 仅兼容旧数据
        jcTypeId: null, // 集采类型
        isSunshineProcurement: '2', // 默认否
        isTemporaryPurchase: '2', // 默认否
        isServiceFee: '2', // 默认否
        isUse: '2', // 默认停用
        beginDate: null,
        endDate: null,
        imageUrl: null,
        sunshineCode: null,
        locationId: null,
        hisChargeCode: null,
        hisChargeName: null,
        hisChargeSpeci: null,
        hisChargeModel: null,
        hisChargePrice: null,
        materialCategoryId: null,
        hrpCode: null,
        hrpSpeci: null,
        hrpSeq: null,
        hrpUnit: null,
        hrpPrice: null,
        sunshinePlatformId: null,
        sunshineName: null,
        sunshineDeliveryAgreementNo: null,
        sunshineDeliveryEnterpriseNo: null,
        sunshineDeliveryEnterprise: null,
        sunshinePackagingSpec: null,
        sunshineSpec: null,
        sunshineUnit: null,
        sunshineModel: null,
        sunshinePrice: null,
        sunshineFactoryNo: null,
        sunshineFactory: null,
        sunshineCategoryCode: null,
        sunshineProductCode: null,
        sunshinePurchaseCategory: null,
        sunshineFirstLevel: null,
        sunshineSecondLevel: null,
        sunshineThirdLevel: null,
        sunshineSource: null,
        sunshineCoefficient: null,
        selectionReason: null,
        focus18Category: null,
        focus18ClassCode: null,
        focus18Level1: null,
        focus18Level2: null,
        focus18Level3: null,
        focus18GenericCode: null,
        focus18MedicalGenericName: null,
        focus18MaterialCode: null,
        focus18Material: null,
        focus18FeatureCode: null,
        focus18FeatureParam: null,
        minPackageQty: null
      };
    },
    // 表单重置
    reset() {
      this.form = this.createDefaultForm();
      this.originalIsUse = null;
      this.periodDateLongTerm = false;
      this.periodDateTypedRaw = '';
      this.statusLogList = [];
      this.changeLogList = [];
      this.timelineList = [];
      this.resetForm("form");
    },
    normalizeSwitchValue(val, defaultVal = '2') {
      if (val === null || val === undefined || val === '') return defaultVal;
      return String(val);
    },
    /** 耗材档案是否/启用类字段为「是」（值为 1） */
    isMaterialYesValue(val) {
      return val === '1' || val === 1;
    },
    formatStorageWay(val) {
      if (val == null || val === '') return '--';
      const dict = (this.dict && this.dict.type && this.dict.type.way_status) || [];
      const hit = dict.find(d => String(d.value) === String(val));
      return hit ? hit.label : val;
    },
    syncPeriodDateLongTermFromForm() {
      this.periodDateLongTerm = this.form.periodDate === '2099-12-12';
    },
    togglePeriodDateLongTerm() {
      if (this.isViewMode) return;
      this.periodDateLongTerm = !this.periodDateLongTerm;
      if (this.periodDateLongTerm) {
        this.form.periodDate = '2099-12-12';
      } else if (this.form.periodDate === '2099-12-12') {
        this.form.periodDate = null;
      }
    },
    onPeriodDatePickerChange(val) {
      this.periodDateLongTerm = val === '2099-12-12';
      if (val) this.periodDateTypedRaw = '';
    },
    onPeriodDateCaptureInput(e) {
      if (!e || !e.target || e.target.tagName !== 'INPUT') return;
      this.periodDateTypedRaw = e.target.value;
    },
    onPeriodDateCaptureBlur(e) {
      if (!e || !e.target || e.target.tagName !== 'INPUT') return;
      if (this.periodDateLongTerm || this.isViewMode) return;
      const raw = this.periodDateTypedRaw || e.target.value;
      this.applyFlexiblePeriodDate(raw);
    },
    onPeriodDateCaptureEnter(e) {
      if (!e || !e.target || e.target.tagName !== 'INPUT') return;
      if (this.periodDateLongTerm || this.isViewMode) return;
      const raw = this.periodDateTypedRaw || e.target.value;
      const ok = this.applyFlexiblePeriodDate(raw);
      if (ok) {
        e.preventDefault();
        e.target.blur();
      }
    },
    applyFlexiblePeriodDate(raw) {
      const normalized = this.normalizeFlexibleDate(raw);
      if (!normalized) return false;
      this.form.periodDate = normalized;
      this.periodDateLongTerm = normalized === '2099-12-12';
      this.periodDateTypedRaw = '';
      this.$nextTick(() => {
        // 再写一次，覆盖日期组件把非法输入清空后的空值
        this.form.periodDate = normalized;
      });
      return true;
    },
    /**
     * 兼容：20270214、2027/02/14、2027.02.14、2027年02月14日、2027-2-14
     */
    normalizeFlexibleDate(input) {
      if (input == null) return null;
      let s = String(input).trim().replace(/[,，。.]+$/g, '').trim();
      if (!s) return null;
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
        return this.isValidYmd(s) ? s : null;
      }
      let m = s.match(/^(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})$/);
      if (m) return this.toYmd(m[1], m[2], m[3]);
      m = s.match(/^(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?$/);
      if (m) return this.toYmd(m[1], m[2], m[3]);
      m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
      if (m) return this.toYmd(m[1], m[2], m[3]);
      return null;
    },
    toYmd(y, m, d) {
      const yy = String(y);
      const mm = String(m).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      const s = `${yy}-${mm}-${dd}`;
      return this.isValidYmd(s) ? s : null;
    },
    isValidYmd(s) {
      const parts = String(s).split('-');
      if (parts.length !== 3) return false;
      const y = Number(parts[0]);
      const m = Number(parts[1]);
      const d = Number(parts[2]);
      if (!y || !m || !d) return false;
      const dt = new Date(y, m - 1, d);
      return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
    },
    hydrateMaterialForm(row) {
      const merged = { ...this.createDefaultForm(), ...(row || {}) };
      merged.isUse = this.normalizeSwitchValue(merged.isUse);
      merged.isGz = this.normalizeSwitchValue(merged.isGz);
      merged.isBilling = this.normalizeSwitchValue(merged.isBilling);
      merged.isFollow = this.normalizeSwitchValue(merged.isFollow);
      merged.isMonitor = this.normalizeSwitchValue(merged.isMonitor);
      merged.isProcure = this.normalizeSwitchValue(
        merged.isProcure != null ? merged.isProcure : merged.isCentralizedProcurement
      );
      merged.isCentralizedProcurement = merged.isProcure;
      merged.isSunshineProcurement = this.normalizeSwitchValue(merged.isSunshineProcurement);
      merged.isTemporaryPurchase = this.normalizeSwitchValue(merged.isTemporaryPurchase);
      merged.isServiceFee = this.normalizeSwitchValue(merged.isServiceFee);
      merged.udiNo = sanitizeUdiNo(merged.udiNo);
      // 储存方式改为文本框：库内码值(1/2)展示为中文，保存时后端再归一化
      if (merged.isWay != null && merged.isWay !== '') {
        const wayLabel = this.formatStorageWay(merged.isWay);
        if (wayLabel && wayLabel !== '--') {
          merged.isWay = wayLabel;
        }
      }
      return merged;
    },
    nameChange(val){
      if (!val || val.trim() === '') {
        this.form.referredName = '';
        return;
      }

      // 提取每个字符的首字母
      const pinYinCode = pinyin(val, {
        pattern: 'first',
        toneType: 'none',
        type: 'array',
      }).join('').toUpperCase();

      this.form.referredName = pinYinCode;
    },
    /** 顶部查询文本：输入时自动去掉所有空白（含全角空格） */
    stripQuerySpaces(val) {
      if (val == null || val === '') {
        return val == null ? '' : val;
      }
      return String(val).replace(/[\s\u3000]+/g, '');
    },
    normalizeQueryTextField(field) {
      const current = this.queryParams[field];
      const cleaned = this.stripQuerySpaces(current);
      if (cleaned !== current) {
        this.queryParams[field] = cleaned;
      }
    },
    sanitizeAllQueryTextFields() {
      ['name', 'udiNo', 'registerNo', 'sunshineCode', 'hisChargeItemId', 'hisChargeItemName', 'hisChargeItemSpeci', 'speci'].forEach((field) => {
        this.normalizeQueryTextField(field);
      });
      this.queryParams.code = undefined;
      this.queryParams.udiNo = sanitizeUdiNo(this.queryParams.udiNo);
    },
    onMoreSearchTypesChange(val) {
      const set = new Set(val || []);
      // 启用/日期/高值/供应商为固定检索，不随更多检索勾选清空
      if (!set.has('factory')) this.queryParams.factoryId = undefined;
      if (!set.has('locationId')) this.queryParams.locationId = undefined;
      if (!set.has('isProcure')) this.queryParams.isProcure = '';
      if (!set.has('isFollow')) this.queryParams.isFollow = '';
      if (!set.has('isBilling')) this.queryParams.isBilling = '';
      if (!set.has('hisBindStatus')) this.queryParams.hisBindStatus = undefined;
      if (!set.has('storeroomIds')) this.queryParams.storeroomIds = [];
      if (!set.has('financeCategoryIds')) this.queryParams.financeCategoryIds = [];
      if (!set.has('materialCategoryIds')) this.queryParams.materialCategoryIds = [];
      this.queryParams.code = undefined;
      ['name', 'udiNo', 'registerNo', 'sunshineCode', 'speci', 'hisChargeItemId', 'hisChargeItemName', 'hisChargeItemSpeci'].forEach((k) => {
        if (!set.has(k)) this.queryParams[k] = undefined;
      });
    },
    moreSearchTypeLabel(t) {
      const hit = (this.moreSearchOptions || []).find(o => o.value === t);
      return (hit && hit.label) || t;
    },
    moreSearchFieldClass(t) {
      if (['isProcure', 'isFollow', 'isBilling', 'hisBindStatus'].includes(t)) {
        return 'more-search-field--short';
      }
      if (['factory', 'storeroomIds', 'financeCategoryIds', 'materialCategoryIds', 'locationId'].includes(t)) {
        return 'more-search-field--select';
      }
      return 'more-search-field--text';
    },
    moreSearchPlaceholderFor(t) {
      const map = {
        name: '产品名称/编码',
        udiNo: 'UDI',
        registerNo: '注册证号',
        sunshineCode: '阳采编码',
        speci: '规格',
        hisChargeItemId: '收费编码',
        hisChargeItemName: '收费名称',
        hisChargeItemSpeci: '收费规格'
      };
      return map[t] || '请输入关键字';
    },
    getBuiltInMoreSearchDefaults() {
      return this.builtInMoreSearchDefaults.slice();
    },
    getMoreSearchStorageKey() {
      return this.moreSearchStorageKey;
    },
    loadMoreSearchDefaults() {
      const bar = this.$refs.moreSearchBar;
      if (bar && typeof bar.loadDefaults === 'function') {
        const loaded = bar.loadDefaults();
        return this.sanitizeMoreSearchTypes(loaded);
      }
      const fallback = this.getBuiltInMoreSearchDefaults();
      try {
        const raw = localStorage.getItem(this.getMoreSearchStorageKey());
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return fallback;
        const cleaned = this.sanitizeMoreSearchTypes(parsed);
        return cleaned.length ? cleaned : fallback;
      } catch (e) {
        return fallback;
      }
    },
    /** 去掉已改为固定检索的维度；历史「产品编码」合并进「产品名称」 */
    sanitizeMoreSearchTypes(types) {
      const fixed = new Set(['supplier', 'isUse', 'dateRange', 'isGz']);
      const allow = new Set((this.moreSearchOptions || []).map(o => o.value));
      const mapped = [];
      (types || []).forEach((v) => {
        const key = v === 'code' ? 'name' : v;
        if (allow.has(key) && !fixed.has(key) && mapped.indexOf(key) === -1) {
          mapped.push(key);
        }
      });
      return mapped;
    },
    /** 仅保留已勾选的更多检索条件到请求参数 */
    applyMoreSearchToQueryParams(target) {
      const set = new Set(this.moreSearchTypes || []);
      // 固定检索始终参与查询，不在此清空
      if (!set.has('factory')) target.factoryId = undefined;
      if (!set.has('locationId')) target.locationId = undefined;
      if (!set.has('isProcure')) target.isProcure = undefined;
      if (!set.has('isFollow')) target.isFollow = undefined;
      if (!set.has('isBilling')) target.isBilling = undefined;
      if (!set.has('hisBindStatus')) target.hisBindStatus = undefined;
      if (!set.has('storeroomIds')) target.storeroomIds = [];
      if (!set.has('financeCategoryIds')) target.financeCategoryIds = [];
      if (!set.has('materialCategoryIds')) target.materialCategoryIds = [];
      target.code = undefined;
      ['name', 'udiNo', 'registerNo', 'sunshineCode', 'speci', 'hisChargeItemId', 'hisChargeItemName', 'hisChargeItemSpeci'].forEach((k) => {
        if (!set.has(k)) target[k] = undefined;
      });
    },
    /** 顶部日期：支持 20210112 / 2021-01-12 / 2021/01/12 等紧凑输入 */
    applyQueryDateField(field, rawValue) {
      const s = String(rawValue == null ? '' : rawValue).trim();
      if (!s) {
        this.queryParams[field] = null;
        return;
      }
      const normalized = normalizeCompactDateInput(s);
      if (normalized && isValidYmd(normalized)) {
        this.queryParams[field] = normalized;
        return;
      }
      const digitsOnly = s.replace(/\D/g, '');
      if (/^\d{8}$/.test(digitsOnly) || /^\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}$/.test(s)) {
        this.queryParams[field] = null;
      }
    },
    onQueryDateBlur(field, e) {
      const raw = readDatePickerInputValue(e, this.queryParams[field]);
      const trimmed = String(raw == null ? '' : raw).trim();
      if (!trimmed) {
        const current = normalizeCompactDateInput(this.queryParams[field]);
        if (current && isValidYmd(current)) return;
        this.queryParams[field] = null;
        return;
      }
      this.applyQueryDateField(field, trimmed);
    },
    onQueryDateChange(field, value) {
      if (value == null || value === '') {
        this.queryParams[field] = null;
        return;
      }
      const normalized = normalizeCompactDateInput(value);
      if (normalized && isValidYmd(normalized)) {
        this.queryParams[field] = normalized;
        return;
      }
      this.applyQueryDateField(field, value);
    },
    onQueryDateEnter(field, e) {
      const raw = e && e.target ? e.target.value : '';
      this.applyQueryDateField(field, raw);
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.sanitizeAllQueryTextFields();
      this.queryParams.pageNum = 1;
      this.clearCrossPageSelection();
      this.getList();
    },
    saveMoreSearchDefaults() {
      this.moreSearchTypes = this.sanitizeMoreSearchTypes(this.moreSearchTypes);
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
    /** 工具栏「更多操作」 */
    handleMoreOpsCommand(command) {
      switch (command) {
        case 'batchUpdate':
          this.openBatchUpdateDialog();
          break;
        case 'updateReferred':
          this.handleUpdateReferred();
          break;
        case 'batchDelete':
          this.handleDelete();
          break;
        case 'chargeItem':
          this.openChargeItemDialog();
          break;
        case 'importAdd':
          this.handleMaterialImport('add');
          break;
        case 'importUpdate':
          this.handleMaterialImport('update');
          break;
        case 'syncGzToChargeItem':
          this.handleSyncGzToChargeItem();
          break;
        case 'pushArchive':
          this.handlePushArchive();
          break;
        default:
          break;
      }
    },
    /** 表格行「操作」下拉 */
    handleRowOpsCommand(command, row) {
      switch (command) {
        case 'hisSync':
          this.handleHisSyncMaterial(row);
          break;
        case 'copy':
          this.handleCopy(row);
          break;
        case 'view':
          this.handleView(row);
          break;
        case 'edit':
          this.handleUpdate(row);
          break;
        case 'delete':
          this.handleDelete(row);
          break;
        default:
          break;
      }
    },
    onQueryUdiNoBlur() {
      this.normalizeQueryTextField('udiNo');
      this.queryParams.udiNo = sanitizeUdiNo(this.queryParams.udiNo);
    },
    onMoreSearchInputBlur(t) {
      if (t === 'udiNo') {
        this.onQueryUdiNoBlur();
      }
    },
    onFormUdiNoBlur() {
      this.form.udiNo = sanitizeUdiNo(this.form.udiNo);
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.resetForm("queryForm");
      this.moreSearchTypes = this.loadMoreSearchDefaults();
      this.queryParams.beginDate = null;
      this.queryParams.endDate = null;
      this.queryParams.isUse = '1';
      this.queryParams.isGz = '';
      this.queryParams.isFollow = '';
      this.queryParams.isProcure = '';
      this.queryParams.isBilling = '';
      this.queryParams.storeroomIds = [];
      this.queryParams.financeCategoryIds = [];
      this.queryParams.materialCategoryIds = [];
      this.queryParams.supplierId = undefined;
      this.queryParams.factoryId = undefined;
      this.queryParams.locationId = undefined;
      this.queryParams.udiNo = undefined;
      this.queryParams.registerNo = undefined;
      this.queryParams.sunshineCode = undefined;
      this.queryParams.hisChargeItemId = undefined;
      this.queryParams.hisChargeItemName = undefined;
      this.queryParams.hisChargeItemSpeci = undefined;
      this.queryParams.hisBindStatus = undefined;
      this.queryParams.speci = undefined;
      // 清空派生搜索参数，避免残留影响查询/导出
      this.queryParams.code = undefined;
      this.queryParams.name = undefined;
      this.queryParams.nameSearch = undefined;
      this.queryParams.orderByColumn = 'm.createTime';
      this.queryParams.isAsc = 'desc';
      this.onMoreSearchTypesChange(this.moreSearchTypes);
      const table = this.$refs.materialTable;
      if (table && typeof table.clearSort === 'function') {
        table.clearSort();
      }
      this.handleQuery();
    },
    resetMaterialImportPreviewState() {
      this.stopMaterialImportValidateProgress();
      this.upload.validated = false;
      this.upload.valid = false;
      this.upload.totalRows = 0;
      this.upload.errorCount = 0;
      this.upload.errors = [];
      this.upload.validateProgress = 0;
      this.upload.validateProgressVisible = false;
      this.upload.validateProgressStatus = undefined;
      this.upload.validateProgressText = "";
      this.upload.validateProgressHint = "";
      this.upload.progressTitle = "校验解析进度";
      this.importPreview.title = "导入解析结果";
      this.importPreview.rows = [];
      this.importPreview.columns = [];
      this.importPreview.resultFilter = "all";
      this.importPreview.tableKey = "material-import-table";
      this.importPreview.visible = false;
    },
    handleMaterialImport(mode) {
      if (this.isZqTcmTenant && mode === 'add') {
        this.$modal.msgWarning('枣强县中医院不允许手工新增，请从HIS系统同步');
        return;
      }
      if (this.isZqTcmTenant && mode === 'update') {
        this.$modal.msgWarning('枣强县中医院暂不支持更新导入，请在产品档案中逐条修改财务分类、生产厂家、供应商与单价');
        return;
      }
      this.upload.mode = mode === "update" ? "update" : "add";
      this.upload.title = this.upload.mode === "update" ? "耗材档案更新导入" : "耗材档案新增导入";
      this.upload.pendingFile = null;
      this.resetMaterialImportPreviewState();
      this.upload.open = true;
      this.$nextTick(() => {
        if (this.$refs.materialImportUpload) this.$refs.materialImportUpload.clearFiles();
      });
    },
    closeMaterialImport() {
      this.upload.open = false;
      this.upload.pendingFile = null;
      this.resetMaterialImportPreviewState();
      if (this.$refs.materialImportUpload) this.$refs.materialImportUpload.clearFiles();
    },
    noopMaterialImportUpload() {},
    async handleMaterialImportFileChange(file) {
      const raw = file && file.raw ? file.raw : null;
      this.upload.pendingFile = raw;
      this.resetMaterialImportPreviewState();
      if (!raw) {
        return;
      }
      try {
        const isUpdate = this.upload.mode === "update";
        // 仅接受系统下载/导出的模板表头；新增 V2.1 表头在第 3 行
        const parsed = await parseExcelFileToPreviewRows(raw, {
          headerRowIndex: isUpdate ? 0 : 2,
          hideColumns: [
            "单位ID",
            "生产厂家ID",
            "HIS系统ID",
            "解析后供应商ID",
            "解析后单位ID",
            "解析后生产厂家ID",
            "解析后财务分类ID",
            "解析后库房分类ID",
            "解析后默认仓库ID"
          ],
          requiredHeaderPrefixes: isUpdate ? null : MATERIAL_IMPORT_ADD_REQUIRED_HEADER_PREFIXES,
          requiredHeaders: isUpdate ? MATERIAL_IMPORT_UPDATE_REQUIRED_HEADERS : null,
          templateErrorMessage: "请核对模板，无法解析！"
        });
        if (!parsed.rows.length) {
          this.upload.pendingFile = null;
          this.resetMaterialImportPreviewState();
          this.$nextTick(() => {
            if (this.$refs.materialImportUpload) this.$refs.materialImportUpload.clearFiles();
          });
          this.$modal.msgWarning("未读到有效明细行，请在系统下载的模板中填写数据后再上传");
          return;
        }
        this.upload.pendingFile = raw;
        this.importPreview.title = isUpdate ? "耗材档案更新导入 — 明细预览" : "耗材档案新增导入 — 明细预览";
        this.importPreview.rows = parsed.rows;
        this.importPreview.columns = parsed.columns;
        this.upload.totalRows = parsed.rows.length;
        this.upload.validated = false;
        this.upload.valid = false;
      } catch (e) {
        const msg = (e && e.message) || "读取 Excel 失败";
        this.upload.pendingFile = null;
        this.resetMaterialImportPreviewState();
        this.$nextTick(() => {
          if (this.$refs.materialImportUpload) this.$refs.materialImportUpload.clearFiles();
        });
        this.$modal.msgError(msg.indexOf("请核对模板") >= 0 ? "请核对模板，无法解析！" : msg);
      }
    },
    handleMaterialImportFileRemove() {
      // 覆盖上传 clearFiles 时会触发 remove，忽略以免清空刚要替换的预览
      if (this._materialImportReplacing) {
        return;
      }
      this.upload.pendingFile = null;
      this.resetMaterialImportPreviewState();
    },
    /** 已有文件时再选新文件：清掉旧文件并解析新数据 */
    handleMaterialImportExceed(files) {
      if (!files || !files.length || this.upload.isUploading) {
        return;
      }
      const uploadRef = this.$refs.materialImportUpload;
      const file = files[0];
      this._materialImportReplacing = true;
      try {
        if (uploadRef && uploadRef.clearFiles) {
          uploadRef.clearFiles();
        }
      } finally {
        this._materialImportReplacing = false;
      }
      if (uploadRef && uploadRef.handleStart) {
        uploadRef.handleStart(file);
      }
      this.handleMaterialImportFileChange({
        raw: file,
        name: file.name || file.fileName || "",
        status: "ready"
      });
    },
    stopMaterialImportValidateProgress() {
      if (this._materialImportProgressTimer) {
        clearInterval(this._materialImportProgressTimer);
        this._materialImportProgressTimer = null;
      }
    },
    formatMaterialImportElapsed(ms) {
      const sec = Math.max(0, Math.floor((ms || 0) / 1000));
      if (sec < 60) {
        return sec + " 秒";
      }
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return m + " 分 " + s + " 秒";
    },
    /**
     * 校验解析 / 确认导入共用进度弹窗（绿色进度条）
     * @param {'validate'|'import'} kind
     * @param {{ total?: number, imported?: number }} real 导入真实进度（仅 import）
     */
    startMaterialImportValidateProgress(kind, real) {
      const isImport = kind === "import";
      this.stopMaterialImportValidateProgress();
      this._materialImportProgressStartedAt = Date.now();
      this._materialImportProgressKind = isImport ? "import" : "validate";
      this.upload.progressTitle = isImport ? "确认导入进度" : "校验解析进度";
      this.upload.validateProgressStatus = undefined;
      this.upload.validateProgressVisible = true;
      if (isImport) {
        const total = Math.max(0, Number((real && real.total) != null ? real.total : (this.upload.totalRows || 0)));
        const imported = Math.max(0, Number((real && real.imported) != null ? real.imported : 0));
        this.applyMaterialImportRealProgress(total, imported);
        this.upload.validateProgressHint = "按块写入数据库，进度与已导入条数同步";
        return;
      }
      this.upload.validateProgress = 2;
      const rows = this.upload.totalRows || ((this.importPreview.rows && this.importPreview.rows.length) || 0);
      this.upload.validateProgressText = rows
        ? "正在上传并校验 " + rows + " 行数据…"
        : "正在上传并校验解析…";
      this.upload.validateProgressHint = "大文件可能需要数十秒，请稍候，进度会在服务端完成后自动结束";
      // 校验仍为整批接口：缓升动画最高 95%，返回后到 100%
      this._materialImportProgressTimer = setInterval(() => {
        const elapsed = Date.now() - this._materialImportProgressStartedAt;
        let next;
        if (elapsed <= 30000) {
          next = 2 + (elapsed / 30000) * 68;
        } else {
          const extra = Math.min(25, ((elapsed - 30000) / 90000) * 25);
          next = 70 + extra;
        }
        next = Math.min(95, Math.floor(next));
        if (next > this.upload.validateProgress) {
          this.upload.validateProgress = next;
        }
        this.upload.validateProgressText = rows
          ? "正在校验 " + rows + " 行…已用时 " + this.formatMaterialImportElapsed(elapsed)
          : "正在校验解析…已用时 " + this.formatMaterialImportElapsed(elapsed);
      }, 300);
    },
    /** 确认导入：进度条与「共/已导入/剩余」条数一一对应 */
    applyMaterialImportRealProgress(total, imported) {
      const t = Math.max(0, Number(total) || 0);
      const done = Math.min(t, Math.max(0, Number(imported) || 0));
      const remain = Math.max(0, t - done);
      const pct = t > 0 ? Math.min(100, Math.floor((done * 100) / t)) : 0;
      this.upload.validateProgress = pct;
      this.upload.validateProgressText = "共" + t + "条，正在导入" + done + "条，剩余" + remain + "条";
    },
    finishMaterialImportValidateProgress(ok) {
      this.stopMaterialImportValidateProgress();
      const elapsed = Date.now() - (this._materialImportProgressStartedAt || Date.now());
      const isImport = this._materialImportProgressKind === "import";
      this.upload.validateProgress = 100;
      this.upload.validateProgressStatus = ok ? "success" : "exception";
      if (isImport) {
        this.upload.validateProgressText = ok
          ? "导入完成（用时 " + this.formatMaterialImportElapsed(elapsed) + "）"
          : "导入失败（用时 " + this.formatMaterialImportElapsed(elapsed) + "）";
      } else {
        this.upload.validateProgressText = ok
          ? "校验完成（用时 " + this.formatMaterialImportElapsed(elapsed) + "）"
          : "校验未通过（用时 " + this.formatMaterialImportElapsed(elapsed) + "）";
      }
      this.upload.validateProgressHint = "";
      const hideDelay = ok ? 900 : 1600;
      setTimeout(() => {
        this.upload.validateProgressVisible = false;
      }, hideDelay);
      return hideDelay;
    },
    unwrapMaterialImportChunkPayload(res) {
      if (!res) return {};
      if (res.data && typeof res.data === "object" && (res.data.taskId != null || res.data.total != null || res.data.imported != null)) {
        return res.data;
      }
      return res;
    },
    downloadMaterialImportTemplate() {
      if (this.upload.mode !== "update") {
        this.download("foundation/material/importAddTemplate", {}, "耗材档案新增导入模板.xlsx");
        return;
      }
      const selectedIds = Object.keys(this.selectedRowMap || {}).filter(Boolean);
      let params;
      if (selectedIds.length) {
        params = { includeMaterialIds: selectedIds.join(","), includeDisabledInList: true };
      } else {
        params = this.buildMaterialQueryParams(false);
      }
      this.download("foundation/material/importUpdateTemplate", params, "耗材档案更新导入模板.xlsx", { timeout: 300000 });
    },
    materialImportValidationMessage(v) {
      if (!v || typeof v !== "object") {
        return "";
      }
      const a = v["数据校验结果"];
      const b = v.validationResult;
      if (a != null && String(a) !== "") {
        return String(a);
      }
      if (b != null && String(b) !== "") {
        return String(b);
      }
      return "";
    },
    applyMaterialImportCompactValidations(payload, title) {
      const local = this.importPreview.rows || [];
      const vals = (payload && payload.rowValidations) || [];
      const dataVals = vals.filter((v) => v && !v.blank);
      const dataRowsHint = payload && payload.dataRows != null ? Number(payload.dataRows) : dataVals.length;
      const applyOne = (row, v) => {
        if (!row || !v) return;
        const msg = this.materialImportValidationMessage(v);
        this.$set(row, "数据校验结果", msg || "校验未返回结果");
        if (v._errorColumns && v._errorColumns.length) {
          this.$set(row, "_errorColumns", v._errorColumns);
        } else if (Object.prototype.hasOwnProperty.call(row, "_errorColumns")) {
          this.$delete(row, "_errorColumns");
        }
      };
      let applied = 0;
      if (local.length && dataVals.length && local.length === dataVals.length) {
        dataVals.forEach((v, i) => {
          applyOne(local[i], v);
          applied += 1;
        });
      } else if (local.length && vals.length) {
        // 行数不完全一致时：按服务端非空行顺序尽量回写
        let li = 0;
        vals.forEach((v) => {
          if (!v || v.blank) return;
          applyOne(local[li], v);
          li += 1;
          applied += 1;
        });
        if (local.length !== dataRowsHint) {
          this.$modal.msgWarning(
            "本地明细 " + local.length + " 行与服务端有效行 " + dataRowsHint + " 不完全一致，请核对标红结果"
          );
        }
      } else {
        this.$modal.msgWarning("未找到本地明细或服务端未返回校验行，请重新选择文件后再校验");
      }
      // 强制触发表格（含固定列）重绘，避免仍显示「待校验」
      this.importPreview.rows = local.slice();
      this.importPreview.tableKey = "m-import-" + Date.now();
      if (applied > 0 && typeof this.$forceUpdate === "function") {
        this.$forceUpdate();
      }
      this.applyMaterialImportValidationMeta(payload, title);
    },
    /** 兼容 res / res.data 两种包一层结构 */
    unwrapMaterialImportPayload(resOrPayload) {
      if (!resOrPayload || typeof resOrPayload !== "object") {
        return {};
      }
      if (
        Array.isArray(resOrPayload.rowValidations) ||
        Array.isArray(resOrPayload.previewRows) ||
        resOrPayload.previewMode != null ||
        typeof resOrPayload.valid === "boolean"
      ) {
        return resOrPayload;
      }
      const inner = resOrPayload.data;
      if (inner && typeof inner === "object") {
        return inner;
      }
      return {};
    },
    applyMaterialImportValidationMeta(payload, title) {
      const rows = (this.importPreview && this.importPreview.rows) || [];
      const cols = this.importPreview.columns || [];
      if (cols.indexOf("数据校验结果") < 0) {
        this.importPreview.columns = ["数据校验结果", ...cols];
      }
      this.importPreview.title = title || "导入解析结果";
      this.importPreview.visible = false;
      const errors = (payload && payload.errors) || [];
      let errorCount = 0;
      rows.forEach((row) => {
        const r = row && row["数据校验结果"] != null ? String(row["数据校验结果"]) : "";
        if (!r || r.indexOf("空行") === 0) return;
        if (r === "校验通过" || r.indexOf("校验通过") === 0 || r === "导入成功") return;
        if (r === "待校验" || r.indexOf("待校验") === 0) return;
        errorCount += 1;
      });
      this.upload.validated = true;
      this.upload.valid = !!payload && payload.valid === true;
      this.upload.totalRows = payload && payload.dataRows != null
        ? payload.dataRows
        : (payload && payload.totalRows != null ? payload.totalRows : rows.length);
      this.upload.errorCount = errorCount;
      this.upload.errors = errors;
    },
    /** 旧版 full 预览：只把校验字段合并进本地行，绝不改列名/明细 */
    mergeLocalMaterialImportValidationFromPreviewRows(payload, title) {
      const local = this.importPreview.rows || [];
      const serverRows = (payload && payload.previewRows) || [];
      const n = Math.min(local.length, serverRows.length);
      for (let i = 0; i < n; i++) {
        const row = local[i];
        const s = serverRows[i];
        if (!row || !s) continue;
        if (s["数据校验结果"] != null) {
          this.$set(row, "数据校验结果", s["数据校验结果"]);
        }
        if (s._errorColumns && s._errorColumns.length) {
          this.$set(row, "_errorColumns", s._errorColumns);
        } else if (Object.prototype.hasOwnProperty.call(row, "_errorColumns")) {
          this.$delete(row, "_errorColumns");
        }
      }
      this.applyMaterialImportValidationMeta(payload, title);
    },
    showMaterialImportPreviewFromPayload(payload, title) {
      const p = this.unwrapMaterialImportPayload(payload);
      const localRows = (this.importPreview && this.importPreview.rows) || [];
      // 新增导入：本地上传预览的列名/明细是唯一真相，校验后只回写结果
      if (this.upload.mode !== "update" && localRows.length) {
        if (Array.isArray(p.rowValidations)) {
          this.applyMaterialImportCompactValidations(p, title);
          return;
        }
        if (Array.isArray(p.previewRows) && p.previewRows.length) {
          this.mergeLocalMaterialImportValidationFromPreviewRows(p, title);
          return;
        }
        this.applyMaterialImportValidationMeta(p, title);
        this.$modal.msgWarning("未收到逐行校验结果，请重新上传后再校验");
        return;
      }
      if (p.previewMode === "compact" && Array.isArray(p.rowValidations)) {
        this.applyMaterialImportCompactValidations(p, title);
        return;
      }
      const rows = p.previewRows || [];
      // 预览只展示模板列；隐藏内部 ID / 解析字段（与 V2.1 模板无关）
      const hideCols = new Set([
        "单位ID",
        "生产厂家ID",
        "HIS系统ID",
        "解析后供应商ID",
        "解析后单位ID",
        "解析后生产厂家ID",
        "解析后财务分类ID",
        "解析后库房分类ID",
        "解析后默认仓库ID"
      ]);
      const cols = rows.length
        ? Object.keys(rows[0]).filter((c) => {
            if (!c || c.charAt(0) === "_") return false;
            if (hideCols.has(c)) return false;
            if (c.indexOf("解析后") === 0) return false;
            return true;
          })
        : [];
      const preferred = ["数据校验结果"];
      this.importPreview.title = title || "导入解析结果";
      this.importPreview.rows = rows;
      this.importPreview.columns = [
        ...preferred.filter((c) => cols.includes(c)),
        ...cols.filter((c) => !preferred.includes(c))
      ];
      // 解析结果嵌在导入弹窗内展示，不再另开预览窗
      this.importPreview.visible = false;
      const errors = (p.errors) || [];
      let errorCount = 0;
      rows.forEach((row) => {
        const r = row && row["数据校验结果"] != null ? String(row["数据校验结果"]) : "";
        if (!r || r.indexOf("空行") === 0) {
          return;
        }
        if (r === "校验通过" || r.indexOf("校验通过") === 0 || r === "导入成功") {
          return;
        }
        errorCount += 1;
      });
      this.upload.validated = true;
      this.upload.valid = !!p && p.valid === true;
      this.upload.totalRows = p.totalRows != null ? p.totalRows : rows.length;
      this.upload.errorCount = errorCount;
      this.upload.errors = errors;
    },
    getMaterialImportExportRows() {
      const rows = (this.importPreview && this.importPreview.rows) || [];
      const filter = (this.importPreview && this.importPreview.resultFilter) || "all";
      if (filter === "pass") {
        return rows.filter((row) => {
          const s = String((row && row["数据校验结果"]) || "");
          return s === "校验通过" || s.indexOf("校验通过") === 0 || s === "导入成功";
        });
      }
      if (filter === "fail") {
        return rows.filter((row) => {
          const s = String((row && row["数据校验结果"]) || "");
          if (!s || s.indexOf("空行") === 0 || s === "待校验" || s.indexOf("待校验") === 0) {
            return false;
          }
          return !(s === "校验通过" || s.indexOf("校验通过") === 0 || s === "导入成功");
        });
      }
      return rows;
    },
    async exportMaterialImportPreview() {
      try {
        const rows = this.getMaterialImportExportRows();
        if (!rows.length) {
          this.$modal.msgWarning("当前筛选条件下没有可导出的数据");
          return;
        }
        const filter = (this.importPreview && this.importPreview.resultFilter) || "all";
        const tag = filter === "pass" ? "_passed" : filter === "fail" ? "_failed" : "";
        const name = (this.upload.mode === "update" ? "material_update" : "material_add") + "_preview" + tag + "_" + new Date().getTime() + ".xlsx";
        await exportPreviewRowsToXlsx(rows, name);
        this.$modal.msgSuccess("已导出");
      } catch (e) {
        this.$modal.msgError(e.message || "导出失败");
      }
    },
    async submitMaterialImportFlow() {
      const f = this.upload.pendingFile;
      if (!f) {
        this.$modal.msgWarning("请先选择 Excel 文件");
        return;
      }
      this.upload.isUploading = true;
      this.upload.validated = false;
      this.upload.valid = false;
      this.startMaterialImportValidateProgress("validate");
      try {
        const isUpdate = this.upload.mode === "update";
        const res = isUpdate ? await validateMaterialImportUpdate(f) : await validateMaterialImportAdd(f);
        const unwrap = typeof this.unwrapMaterialImportPayload === "function"
          ? this.unwrapMaterialImportPayload
          : (x) => (x && x.data && typeof x.data === "object" ? x.data : (x || {}));
        const d = unwrap.call(this, res);
        if (!d || (typeof d.valid !== "boolean" && !Array.isArray(d.rowValidations) && !Array.isArray(d.previewRows))) {
          this.finishMaterialImportValidateProgress(false);
          this.$modal.msgError("校验接口未返回有效结果，请刷新页面后重试");
          return;
        }
        this.showMaterialImportPreviewFromPayload(d, isUpdate ? "耗材档案更新导入 — 解析结果" : "耗材档案新增导入 — 解析结果");
        const missingFactories = (d.missingFactories || []).filter(Boolean);
        if (isUpdate && missingFactories.length && !(d.errors && d.errors.length)) {
          this.finishMaterialImportValidateProgress(false);
          this.openMissingFactoryDialog(missingFactories);
          return;
        }
        if (!d.valid) {
          this.finishMaterialImportValidateProgress(false);
          this.$modal.msgWarning("校验未通过，请在下方表格中查看红色问题行");
          return;
        }
        this.finishMaterialImportValidateProgress(true);
        if (isUpdate && d.warnings && d.warnings.length) {
          await this.$alert("<div style='overflow:auto;max-height:60vh'>" + d.warnings.join("<br/>") + "</div>", "提示：更新导入不会变更产品档案编码", { dangerouslyUseHTMLString: true });
        }
        this.$modal.msgSuccess("校验已通过，请确认下方解析结果后点击「确认导入」");
      } catch (e) {
        this.finishMaterialImportValidateProgress(false);
        if (e === "cancel" || e === "close") {
          return;
        }
        // request 拦截器已弹过的带 responseData；本地异常必须提示，否则结果列会一直停在「待校验」
        if (e && !e.responseData) {
          const msg = (e && (e.message || e.msg)) || "校验解析失败，请刷新页面后重试";
          this.$modal.msgError(String(msg));
        }
      } finally {
        this.upload.isUploading = false;
      }
    },
    async confirmMaterialImport() {
      const f = this.upload.pendingFile;
      if (!f) {
        this.$modal.msgWarning("请先选择 Excel 文件");
        return;
      }
      if (!this.upload.validated || !this.upload.valid) {
        this.$modal.msgWarning("请先完成校验解析且全部通过后再导入");
        return;
      }
      const previewRows = (this.importPreview && this.importPreview.rows) || [];
      const hasFail = previewRows.some((row) => {
        const s = String((row && row["数据校验结果"]) || "");
        if (!s || s.indexOf("空行") === 0) {
          return false;
        }
        if (s === "待校验" || s.indexOf("待校验") === 0) {
          return true;
        }
        return !(s === "校验通过" || s.indexOf("校验通过") === 0 || s === "导入成功");
      });
      if (hasFail || !previewRows.length) {
        this.$modal.msgWarning("存在未通过或未校验的行，无法导入");
        return;
      }
      const tc = this.upload.totalRows != null ? this.upload.totalRows : 0;
      try {
        await this.$modal.confirm("校验已通过。共 " + tc + " 行数据，确认后写入数据库，是否继续？");
      } catch (e) {
        return;
      }
      this.upload.isUploading = true;
      const totalHint = this.upload.totalRows != null ? this.upload.totalRows : ((this.importPreview.rows && this.importPreview.rows.length) || 0);
      this.startMaterialImportValidateProgress("import", { total: totalHint, imported: 0 });
      try {
        const isUpdate = this.upload.mode === "update";
        const prepRes = isUpdate ? await importMaterialUpdatePrepare(f) : await importMaterialAddPrepare(f);
        const prep = this.unwrapMaterialImportChunkPayload(prepRes);
        const taskId = prep.taskId;
        const total = Number(prep.total != null ? prep.total : totalHint) || 0;
        if (!taskId) {
          throw new Error("未获得导入任务号，请重试");
        }
        this.applyMaterialImportRealProgress(total, 0);
        let finished = false;
        let imported = 0;
        let lastMsg = "";
        const chunkLimit = 1000;
        for (let guard = 0; guard < 100000 && !finished; guard++) {
          const chunkRes = isUpdate
            ? await importMaterialUpdateChunk(taskId, chunkLimit)
            : await importMaterialAddChunk(taskId, chunkLimit);
          const chunk = this.unwrapMaterialImportChunkPayload(chunkRes);
          imported = Number(chunk.imported != null ? chunk.imported : imported) || 0;
          const t = Number(chunk.total != null ? chunk.total : total) || total;
          this.applyMaterialImportRealProgress(t, imported);
          finished = !!chunk.finished;
          if (chunk.msg) {
            lastMsg = String(chunk.msg);
          }
          if (!finished && imported <= 0 && guard > 2) {
            // 防止空转
            break;
          }
        }
        const hideDelay = this.finishMaterialImportValidateProgress(true);
        await new Promise((resolve) => setTimeout(resolve, hideDelay));
        const resultMsg = lastMsg || ("耗材档案" + (isUpdate ? "更新" : "新增") + "导入完成，共 " + imported + " 条");
        this.$alert("<div style='overflow:auto;max-height:60vh;padding:10px 20px 0'>" + resultMsg + "</div>", "导入结果", { dangerouslyUseHTMLString: true });
        this.closeMaterialImport();
        this.refreshListAfterMutation();
      } catch (e) {
        this.finishMaterialImportValidateProgress(false);
        if (e !== "cancel" && e !== "close") {
          if (e && !e.responseData && (e.message || e.msg)) {
            this.$modal.msgError(String(e.message || e.msg));
          }
        }
      } finally {
        this.upload.isUploading = false;
      }
    },
    openMissingFactoryDialog(names) {
      this.missingFactoryDialog.list = names.map((name) => ({ name }));
      this.missingFactoryDialog.selectedNames = names.slice();
      this.missingFactoryDialog.visible = true;
      this.$nextTick(() => {
        const table = this.$refs.missingFactoryTable;
        if (!table) {
          return;
        }
        (this.missingFactoryDialog.list || []).forEach((row) => {
          table.toggleRowSelection(row, true);
        });
      });
    },
    onMissingFactorySelectionChange(selection) {
      this.missingFactoryDialog.selectedNames = (selection || []).map((r) => r.name).filter(Boolean);
    },
    async confirmCreateMissingFactories() {
      const names = this.missingFactoryDialog.selectedNames || [];
      if (!names.length) {
        this.$modal.msgWarning("请勾选需要创建的生产厂家");
        return;
      }
      this.missingFactoryDialog.loading = true;
      try {
        const res = await createFactoriesForMaterialImport(names);
        this.$modal.msgSuccess((res && res.msg) || "已创建生产厂家，请再次点击「校验并导入」");
        this.missingFactoryDialog.visible = false;
      } catch (e) {
        /* request 已提示 */
      } finally {
        this.missingFactoryDialog.loading = false;
      }
    },
    // 多选框选中数据（跨页缓存）
    handleSelectionChange(selection) {
      const pageKeys = (this.materialList || [])
        .map((row) => this.getMaterialRowKey(row))
        .filter(Boolean);
      pageKeys.forEach((key) => {
        if (this.selectedRowMap[key]) {
          this.$delete(this.selectedRowMap, key);
        }
      });
      (selection || []).forEach((row) => {
        const key = this.getMaterialRowKey(row);
        if (key) {
          this.$set(this.selectedRowMap, key, row);
        }
      });
      this.syncSelectionStateFromMap();
    },
    resolveHsPrefixByWarehouseName(name) {
      const n = (name || '').trim();
      if (n.includes('高值耗材')) return 'GZ';
      if (n.includes('低值耗材')) return 'DZ';
      if (n.includes('检验试剂')) return 'SJ';
      return '';
    },
    onStoreroomChange() {
      if (!this.isHsThirdTenant || this.form.id) {
        return;
      }
      // 编码不在选分类时预生成：留空由保存落库时后端取号，避免未保存也占号/撞号
      this.$nextTick(() => {
        if (this.$refs.form) {
          this.$refs.form.validateField('storeroomId');
          if (this.form.code && String(this.form.code).trim()) {
            this.$refs.form.validateField('code');
          }
        }
      });
    },
    /** 处理编码输入 */
    handleCodeInput(value) {
      if (!value || value.trim() === '') {
        this.form.code = '';
      }
    },
    /** 验证编码（blur）：留空不取号；有值才校验前缀与唯一性 */
    async validateCode() {
      if (!this.form.code || this.form.code.trim() === '') {
        return;
      }
      if (this.isHsThirdTenant && this.form.storeroomId) {
        try {
          const wcResp = await getWarehouseCategory(this.form.storeroomId);
          const wc = wcResp && wcResp.data ? wcResp.data : null;
          const prefix = this.resolveHsPrefixByWarehouseName(wc && wc.warehouseCategoryName ? wc.warehouseCategoryName : '');
          if (prefix && !new RegExp("^" + prefix + "\\d{5}$", "i").test(this.form.code.trim())) {
            this.$modal.msgError(`当前库房分类编码规则为：${prefix}+5位数字（如 ${prefix}00001）`);
            return;
          }
        } catch (e) {
          console.error('校验库房分类编码规则失败:', e);
        }
      }
      this.$refs.form.validateField('code');
    },
    async validateHsHighValueRule() {
      if (!this.isHsThirdTenant || !this.form.financeCategoryId) {
        return true;
      }
      try {
        const res = await getFinanceCategory(this.form.financeCategoryId);
        const fc = res && res.data ? res.data : null;
        const fcName = (fc && fc.financeCategoryName) ? fc.financeCategoryName : '';
        if (fcName.includes('高值耗材') && String(this.form.isGz) !== '1') {
          this.$modal.msgError('财务分类为高值耗材时，必须勾选高值标志');
          return false;
        }
      } catch (e) {
        console.error('校验高值规则失败:', e);
      }
      return true;
    },
    /** 新增按钮操作 */
    async handleAdd() {
      if (this.isZqTcmTenant) {
        this.$modal.msgWarning('枣强县中医院不允许手工新增，请从HIS系统同步');
        return;
      }
      this.reset();
      this.materialDialogReady = true;
      this.open = true;
      this.dialogMode = 'add';
      this.isDisabled = false;
      this.title = "添加产品档案";
      this.form.isGz = '2';
      this.form.isBilling = '2';
      this.form.isFollow = '2';
      this.form.isMonitor = '2';
      this.form.isCentralizedProcurement = '2';
      this.form.isSunshineProcurement = '2';
      this.form.isTemporaryPurchase = '2';
      this.form.isServiceFee = '2';
      this.form.isUse = '1'; // 默认为启用
      // 产品编码留空：保存成功时由后端生成；未保存不取号
      this.form.code = '';
      this.activeTab = 'form'; // 默认显示表单视图
    },
    /** 枣强：单条从众阳 HIS 同步耗材档案 */
    handleHisSyncMaterial(row) {
      const id = row && row.id;
      if (!id) {
        this.$modal.msgWarning('未选择产品档案');
        return;
      }
      if (!row.hisId) {
        this.$modal.msgWarning('该产品档案未维护 HIS系统ID，无法同步');
        return;
      }
      this.hisSyncLoadingId = id;
      syncMsunHisMaterialSingle(id).then(res => {
        this.$modal.msgSuccess((res && res.msg) || 'HIS同步完成');
        this.getList();
      }).catch(() => {}).finally(() => {
        this.hisSyncLoadingId = null;
      });
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      this.dialogMode = 'edit';
      this.isDisabled = true; // 修改模式下，耗材编码不可修改
      const id = row.id || this.ids
      getMaterial(id).then(response => {
        this.form = this.hydrateMaterialForm(response.data);
        this.syncPeriodDateLongTermFromForm();
        this.originalIsUse = this.form.isUse;
        this.materialDialogReady = true;
        this.open = true;
        this.isDisabled = true;
        this.title = "修改产品档案";
      });
    },
    /** 查看详情（只读） */
    handleView(row) {
      this.reset();
      this.dialogMode = 'view';
      this.isDisabled = true;
      const id = row.id || this.ids;
      getMaterial(id).then(response => {
        this.form = this.hydrateMaterialForm(response.data);
        this.syncPeriodDateLongTermFromForm();
        this.originalIsUse = this.form.isUse;
        this.materialDialogReady = true;
        this.open = true;
        this.title = "耗材档案详情";
        this.activeTab = 'form';
      });
    },
    copyTextToClipboard(text, emptyLabel) {
      const value = text != null ? String(text).trim() : '';
      if (!value) {
        this.$modal.msgWarning(`${emptyLabel}为空，无法复制`);
        return;
      }
      const done = () => this.$modal.msgSuccess('复制成功');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done).catch(() => this.fallbackCopyText(value, done));
        return;
      }
      this.fallbackCopyText(value, done);
    },
    fallbackCopyText(text, onSuccess) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        if (typeof onSuccess === 'function') onSuccess();
      } catch (e) {
        this.$modal.msgError('复制失败');
      }
      document.body.removeChild(ta);
    },
    copyMaterialCode() {
      this.copyTextToClipboard(this.form && this.form.code, '产品编码');
    },
    copyUdiCode() {
      this.copyTextToClipboard(this.form && this.form.udiNo, 'UDI码');
    },
    exportMaterialArchive() {
      if (!this.form || !this.form.code) {
        this.$modal.msgWarning('暂无可导出的档案');
        return;
      }
      const backup = {
        code: this.queryParams.code,
        name: this.queryParams.name,
        pageNum: this.queryParams.pageNum
      };
      this.queryParams.code = this.form.code;
      this.queryParams.name = undefined;
      this.queryParams.pageNum = 1;
      Promise.resolve(this.handleExport()).finally(() => {
        this.queryParams.code = backup.code;
        this.queryParams.name = backup.name;
        this.queryParams.pageNum = backup.pageNum;
      });
    },
    /** 复制新增：复制基本信息，编码自动生成 */
    async handleCopy(row) {
      const id = row && row.id != null ? row.id : (Array.isArray(this.ids) && this.ids.length === 1 ? this.ids[0] : null);
      if (!id) {
        this.$modal.msgWarning('请选择要复制的产品');
        return;
      }
      this.reset();
      try {
        const response = await getMaterial(id);
        const copied = this.hydrateMaterialForm(response.data);
        copied.id = null;
        copied.code = null;
        copied.createBy = null;
        copied.createTime = null;
        copied.updateBy = null;
        copied.updateTime = null;
        copied.statusChangeReason = null;
        this.form = copied;
        this.syncPeriodDateLongTermFromForm();
        // 复制新增同样留空，保存成功时再生成，避免未保存占号
        this.form.code = '';
        this.dialogMode = 'add';
        this.isDisabled = false;
        this.originalIsUse = null;
        this.title = '复制新增耗材产品';
        this.materialDialogReady = true;
        this.open = true;
        this.activeTab = 'form';
      } catch (e) {
        console.error('复制产品失败:', e);
        this.$modal.msgError('加载产品信息失败，请稍后重试');
      }
    },
    /** 启用/停用开关变更：编辑模式下需填写原因并调用专用接口 */
    onIsUseChange(newVal) {
      if (!this.form.id) return;
      const isEnable = newVal === '1';
      const actionText = isEnable ? '启用' : '停用';
      this.$prompt('请填写' + actionText + '原因', actionText + '原因', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputPattern: /\S+/,
        inputErrorMessage: '原因不能为空',
        inputPlaceholder: '请输入' + actionText + '原因'
      }).then(({ value }) => {
        const api = isEnable ? enableMaterial : disableMaterial;
        api(this.form.id, value).then(() => {
          this.$modal.msgSuccess(actionText + '成功');
          this.originalIsUse = this.form.isUse;
          this.refreshListAfterMutation();
        }).catch(() => {
          this.form.isUse = this.originalIsUse;
        });
      }).catch(() => {
        this.form.isUse = this.originalIsUse;
      });
    },
    /** 弹窗内 Tab 切换：切换到启用停用记录/变更记录时加载数据 */
    onTabClick(tab) {
      if (tab.name === 'statusLog' && this.form.id) {
        getMaterialStatusLog(this.form.id).then(res => {
          this.statusLogList = res.data || [];
        });
      } else if (tab.name === 'changeLog' && this.form.id) {
        getMaterialChangeLog(this.form.id).then(res => {
          this.changeLogList = res.data || [];
        });
        getMaterialTimeline(this.form.id).then(res => {
          this.timelineList = res.data || [];
        });
      } else if (tab.name === 'inboundRecords' && this.form.id) {
        this.$nextTick(() => {
          if (this.$refs.inboundRecordsRef && this.$refs.inboundRecordsRef.loadData) {
            this.$refs.inboundRecordsRef.loadData();
          }
        });
      }
    },
    isBlankValue(v) {
      return v === null || v === undefined || String(v).trim() === '';
    },
    /** 表单字段 prop → 中文名（保存拦截提示用） */
    getMaterialFieldLabel(prop) {
      const map = {
        code: '产品编码',
        name: '产品名称',
        supplierId: '供应商',
        factoryId: '生产厂家',
        speci: '规格',
        unitId: '单位',
        storeroomId: '库房分类',
        financeCategoryId: '财务分类',
        price: '单价',
        isUse: '启用状态',
        minPackageQty: '最小包装数',
        jcTypeId: '集采类型',
        statusChangeReason: '状态变更原因'
      };
      return map[prop] || prop;
    },
    /** 将校验错误整理成「供应商未维护」类文案 */
    formatMaterialFieldErrorTip(prop, message) {
      const label = this.getMaterialFieldLabel(prop);
      const msg = message ? String(message) : '';
      if (!msg || msg.includes('不能为空') || msg.includes('请选择') || msg.includes('请维护')) {
        return `${label}未维护`;
      }
      if (prop === 'price' && (msg.includes('数字') || msg.includes('有效'))) {
        return '单价未维护为有效数字';
      }
      return msg.indexOf(label) >= 0 ? msg : `${label}：${msg}`;
    },
    collectSaveBlockTips() {
      const tips = [];
      const requiredFields = [
        { key: 'name', label: '产品名称' },
        { key: 'supplierId', label: '供应商' },
        { key: 'factoryId', label: '生产厂家' },
        { key: 'speci', label: '规格' },
        { key: 'unitId', label: '单位' },
        { key: 'storeroomId', label: '库房分类' },
        { key: 'financeCategoryId', label: '财务分类' },
        { key: 'price', label: '单价' },
        { key: 'isUse', label: '启用状态' }
      ];
      requiredFields.forEach(item => {
        if (this.isBlankValue(this.form[item.key])) {
          tips.push(`${item.label}未维护`);
        }
      });
      if (!this.isBlankValue(this.form.price) && Number.isNaN(Number(this.form.price))) {
        tips.push('单价未维护为有效数字');
      }
      if (this.form.id != null && this.form.isUse !== this.originalIsUse) {
        const reason = (this.form.statusChangeReason || '').trim();
        if (!reason) {
          tips.push(`状态变更原因未维护（当前为${this.form.isUse === '1' ? '启用' : '停用'}）`);
        }
      }
      return Array.from(new Set(tips));
    },
    /** 从表单校验失败结果 / fields 提取具体未通过项 */
    collectFormInvalidTips(invalidFields) {
      const tips = [];
      if (invalidFields && typeof invalidFields === 'object') {
        Object.keys(invalidFields).forEach(prop => {
          const errs = invalidFields[prop];
          const msg = errs && errs[0] && errs[0].message;
          tips.push(this.formatMaterialFieldErrorTip(prop, msg));
        });
      }
      const formRef = this.$refs && this.$refs.form;
      const fields = formRef && formRef.fields;
      if (Array.isArray(fields)) {
        fields.forEach(f => {
          if (f && f.validateState === 'error') {
            tips.push(this.formatMaterialFieldErrorTip(f.prop, f.validateMessage));
          }
        });
      }
      return Array.from(new Set(tips.filter(Boolean)));
    },
    showSaveBlockedDialog(tips, title = '当前不允许保存') {
      const list = (tips || []).filter(Boolean).map(t => `<li>${t}</li>`).join('');
      const html = `<div style='overflow:auto;max-height:60vh;padding:10px 20px 0'><p>请先完善以下信息后再点击“确定”：</p><ul style='padding-left:18px;line-height:1.8;margin:6px 0 0'>${list || '<li>请检查表单必填项（如规格、供应商、单价等）</li>'}</ul></div>`;
      this.$alert(html, title, { dangerouslyUseHTMLString: true });
    },
    /** 枣强受限编辑：仅校验允许修改的字段 */
    validateZqTcmLimitedFields() {
      const fields = ['supplierId', 'factoryId', 'financeCategoryId', 'price'];
      return new Promise(resolve => {
        let pending = fields.length;
        let valid = true;
        fields.forEach(prop => {
          this.$refs.form.validateField(prop, err => {
            if (err) valid = false;
            pending -= 1;
            if (pending === 0) resolve(valid);
          });
        });
      });
    },
    collectZqTcmSaveBlockTips() {
      const tips = [];
      const requiredFields = [
        { key: 'supplierId', label: '供应商' },
        { key: 'factoryId', label: '生产厂家' },
        { key: 'financeCategoryId', label: '财务分类' },
        { key: 'price', label: '单价' }
      ];
      requiredFields.forEach(item => {
        if (this.isBlankValue(this.form[item.key])) {
          tips.push(`${item.label}未维护`);
        }
      });
      if (!this.isBlankValue(this.form.price) && Number.isNaN(Number(this.form.price))) {
        tips.push('单价未维护为有效数字');
      }
      return Array.from(new Set(tips));
    },
    /** 提交按钮 */
    submitForm() {
      if (this.zqTcmLimitedEdit) {
        this.validateZqTcmLimitedFields().then(valid => {
          if (!valid) {
            const tips = this.collectZqTcmSaveBlockTips().concat(this.collectFormInvalidTips());
            this.showSaveBlockedDialog(Array.from(new Set(tips)));
            return;
          }
          updateMaterial(this.buildUpdatePayload(this.form)).then(() => {
            this.$modal.msgSuccess("修改成功");
            this.open = false;
            this.originalIsUse = null;
            this.refreshListAfterMutation();
          });
        });
        return;
      }
      if (this.form.id != null && this.form.isUse !== this.originalIsUse) {
        const reason = (this.form.statusChangeReason || '').trim();
        if (!reason) {
          this.showSaveBlockedDialog([
            `状态变更原因未维护（当前为${this.form.isUse === '1' ? '启用' : '停用'}）`
          ]);
          return;
        }
      }
      this.$refs["form"].validate((valid, invalidFields) => {
        if (valid) {
          this.form.udiNo = sanitizeUdiNo(this.form.udiNo);
          this.validateHsHighValueRule().then(pass => {
            if (!pass) {
              this.showSaveBlockedDialog(['财务分类为“高值耗材”时，请勾选「高值」标志']);
              return;
            }
            if (this.form.id != null) {
              updateMaterial(this.buildUpdatePayload(this.form)).then(response => {
                this.$modal.msgSuccess("修改成功");
                this.open = false;
                this.originalIsUse = null;
                this.refreshListAfterMutation();
              });
            } else {
              // 留空编码：由服务端在落库成功路径生成；有手工编码则原样提交并查重
              if (!this.form.code || !String(this.form.code).trim()) {
                this.form.code = '';
              }
              addMaterial(this.form).then(response => {
                this.$modal.msgSuccess("新增成功");
                this.open = false;
                this.refreshListAfterMutation();
              });
            }
          });
        } else {
          const tips = this.collectSaveBlockTips().concat(this.collectFormInvalidTips(invalidFields));
          this.showSaveBlockedDialog(Array.from(new Set(tips)));
        }
      });
    },
    buildUpdatePayload(form) {
      const draft = { ...form };
      if (this.zqTcmLimitedEdit) {
        return {
          id: draft.id,
          financeCategoryId: draft.financeCategoryId,
          factoryId: draft.factoryId,
          supplierId: draft.supplierId,
          price: draft.price
        };
      }
      // 前端“集采”开关与后端字段对齐
      draft.isProcure = this.normalizeSwitchValue(
        draft.isProcure != null ? draft.isProcure : draft.isCentralizedProcurement
      );
      const allowFields = [
        'id', 'code', 'name', 'referredName', 'supplierId', 'factoryId', 'speci', 'model', 'price', 'producer',
        'useName', 'registerName', 'registerNo', 'storeroomId', 'materialCategoryId', 'financeCategoryId', 'medicalNo', 'medicalName',
        'salePrice', 'successfulPrice', 'successfulNo', 'successfulType', 'selectionReason', 'packageSpeci', 'minPackageQty',
        'unitId', 'isUse', 'isGz', 'isFollow', 'isMonitor', 'isProcure', 'jcTypeId', 'isSunshineProcurement',
        'isTemporaryPurchase', 'isServiceFee', 'isBilling', 'materialLevel', 'registerLevel', 'riskLevel',
        'firstaidLevel', 'doctorLevel', 'brand', 'useto', 'quality', 'function', 'isWay', 'locationId', 'udiNo',
        'sunshineCode', 'countryNo', 'permitNo', 'description', 'countryName', 'periodDate', 'imageUrl',
        'mainBarcode', 'subBarcode', 'defaultWarehouseId', 'hisId', 'hisChargeItemId',
        'focus18Category', 'focus18ClassCode', 'focus18Level1', 'focus18Level2', 'focus18Level3',
        'focus18GenericCode', 'focus18MedicalGenericName', 'focus18MaterialCode', 'focus18Material',
        'focus18FeatureCode', 'focus18FeatureParam'
      ];
      const payload = {};
      allowFields.forEach(k => {
        if (Object.prototype.hasOwnProperty.call(draft, k)) {
          payload[k] = draft[k];
        }
      });
      if (Object.prototype.hasOwnProperty.call(payload, 'udiNo')) {
        payload.udiNo = sanitizeUdiNo(payload.udiNo);
      }
      return payload;
    },
    openZoomEditor(prop, label) {
      if (!this.isEditMode || !prop || this.zqTcmLimitedEdit) return;
      this.zoomEditor.prop = prop;
      this.zoomEditor.label = label || prop;
      this.zoomEditor.value = this.form[prop] || '';
      this.zoomEditor.visible = true;
    },
    applyZoomEditor() {
      if (this.zoomEditor.prop) {
        this.$set(this.form, this.zoomEditor.prop, this.zoomEditor.value);
        if (this.zoomEditor.prop === 'name') {
          this.nameChange(this.zoomEditor.value);
        }
        if (this.zoomEditor.prop === 'medicalNo') {
          this.fillFocus18FromMedicalNo(this.zoomEditor.value);
        }
      }
      this.zoomEditor.visible = false;
    },
    onMedicalNoBlur() {
      this.fillFocus18FromMedicalNo(this.form && this.form.medicalNo);
    },
    /** 医保编码前15位匹配18类耗材分类代码，命中则回填下方18类字段 */
    fillFocus18FromMedicalNo(medicalNo) {
      const code = medicalNo != null ? String(medicalNo).trim() : '';
      if (!code || code.length < 15) {
        return;
      }
      matchFocus18ByMedicalNo(code).then(res => {
        const hit = res && (res.data !== undefined ? res.data : res);
        if (!hit || !hit.classCode) {
          return;
        }
        this.$set(this.form, 'focus18Category', hit.category || null);
        this.$set(this.form, 'focus18ClassCode', hit.classCode || null);
        this.$set(this.form, 'focus18Level1', hit.level1 || null);
        this.$set(this.form, 'focus18Level2', hit.level2 || null);
        this.$set(this.form, 'focus18Level3', hit.level3 || null);
        this.$set(this.form, 'focus18GenericCode', hit.genericCode || null);
        this.$set(this.form, 'focus18MedicalGenericName', hit.medicalGenericName || null);
        this.$set(this.form, 'focus18MaterialCode', hit.materialCode || null);
        this.$set(this.form, 'focus18Material', hit.material || null);
        this.$set(this.form, 'focus18FeatureCode', hit.featureCode || null);
        this.$set(this.form, 'focus18FeatureParam', hit.featureParam || null);
        this.$modal.msgSuccess('已按医保编码匹配并回填18类重点耗材信息');
      }).catch(() => {});
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const ids = row.id || this.ids;
      this.$modal.confirm('是否确认删除耗材产品编号为"' + ids + '"的数据项？').then(function() {
        return delMaterial(ids);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    /** 导出：与列表相同筛选条件分页拉全量，列展示与表格一致（runConfiguredTableExport） */
    async handleExport() {
      const yesNoDict = (this.dict && this.dict.type && this.dict.type.is_yes_no) || [];
      const wayDict = (this.dict && this.dict.type && this.dict.type.way_status) || [];
      const dictLabel = (options, value) => {
        const v = value === null || value === undefined ? "" : String(value);
        const hit = (options || []).find((d) => String(d.value) === v);
        return hit ? hit.label : v;
      };
      const yesNoText = (v) => (String(v) === "1" ? "是" : "否");
      const fmtCreateDate = (v) => (v ? this.parseTime(v, "{y}-{m}-{d}") : "");

      try {
        this.loading = true;
        const baseQuery = this.buildMaterialQueryParams(false);
        const result = await runConfiguredTableExport({
          reportTitle: "耗材产品维护",
          dateRangeKeys: { start: "beginDate", end: "endDate" },
          query: baseQuery,
          pageSize: 500,
          mode: "all",
          fetchPage: (params) =>
            listMaterial({
              ...baseQuery,
              pageNum: params.pageNum,
              pageSize: params.pageSize,
            }),
          sheetName: "耗材产品",
          columns: [
            { label: "序号", valueGetter: (_, index) => index + 1 },
            { label: "产品编码", prop: "code" },
            { label: "产品名称", prop: "name" },
            { label: "规格", prop: "speci" },
            { label: "单位", prop: "fdUnit.unitName" },
            {
              label: "价格",
              valueGetter: (row) => this.formatPrice4(row && row.price),
            },
            { label: "生产厂家", prop: "fdFactory.factoryName" },
            { label: "供应商", prop: "supplier.name" },
            { label: "库房分类", prop: "fdWarehouseCategory.warehouseCategoryName" },
            { label: "材料类别", prop: "fdMaterialCategory.materialCategoryName" },
            { label: "财务分类", prop: "fdFinanceCategory.financeCategoryName" },
            { label: "注册证号", prop: "registerNo" },
            { label: "医保编码", prop: "medicalNo" },
            { label: "型号", prop: "model" },
            {
              label: "储存方式",
              valueGetter: (row) => dictLabel(wayDict, row && row.isWay),
            },
            {
              label: "货位",
              valueGetter: (row) => {
                const v = row && row.fdLocation && row.fdLocation.locationName;
                return v ? v : "--";
              },
            },
            {
              label: "启用",
              valueGetter: (row) => yesNoText(row && row.isUse),
            },
            {
              label: "高值",
              valueGetter: (row) => dictLabel(yesNoDict, row && row.isGz),
            },
            {
              label: "跟台",
              valueGetter: (row) => dictLabel(yesNoDict, row && row.isFollow),
            },
            {
              label: "集采",
              valueGetter: (row) => dictLabel(yesNoDict, row && row.isProcure),
            },
            {
              label: "集采类型",
              valueGetter: (row) => {
                const v = row && row.fdJcType && row.fdJcType.name;
                return v ? v : "--";
              },
            },
            {
              label: "计费",
              valueGetter: (row) => yesNoText(row && row.isBilling),
            },
            { label: "品牌", prop: "brand" },
            {
              label: "创建日期",
              valueGetter: (row) => fmtCreateDate(row && row.createTime),
            },
            { label: "收费编码", prop: "hisChargeItemId" },
            {
              label: "收费名称",
              valueGetter: (row) => {
                const v = row && row.hisChargeItemName;
                return v != null && String(v).trim() !== "" ? v : "--";
              },
            },
            {
              label: "收费规格",
              valueGetter: (row) => {
                const v = row && row.hisChargeItemSpeci;
                return v != null && String(v).trim() !== "" ? v : "--";
              },
            },
            {
              label: "收费单价(HIS)",
              valueGetter: (row) => {
                const v = row && row.hisChargeItemPrice;
                return v != null && v !== "" ? this.formatPrice4(v) : "--";
              },
            },
            { label: "最小包装数", prop: "minPackageQty" },
          ],
        });
        this.$modal.msgSuccess(`已导出 ${result.rowCount} 条`);
      } catch (e) {
        this.$modal.msgWarning((e && e.message) || "导出失败");
      } finally {
        this.loading = false;
      }
    },
    /** 更新名称简码 */
    handleUpdateReferred() {
      if (!this.ids || this.ids.length === 0) {
        this.$modal.msgWarning("请先选择要更新简码的产品档案");
        return;
      }
      this.$modal.confirm("是否为选中的产品档案更新名称简码？").then(() => {
        return updateMaterialReferred(this.ids);
      }).then(() => {
        this.$modal.msgSuccess("更新简码成功");
        this.refreshListAfterMutation();
      }).catch(() => {});
    },
    openBatchUpdateDialog() {
      if (this.isZqTcmTenant) {
        this.$modal.msgWarning('枣强县中医院暂仅支持逐条修改产品档案的财务分类、生产厂家、供应商与单价');
        return;
      }
      if (!this.total || this.total <= 0) {
        this.$modal.msgWarning("当前查询没有可批量修改的产品档案，请先搜索");
        return;
      }
      this.resetBatchUpdateForm();
      this.batchUpdateDialog.visible = true;
    },
    buildBatchUpdatePatchPayload() {
      const f = this.batchUpdateDialog.form;
      const payload = {};
      let hasField = false;
      const assignIfSet = (key, val) => {
        if (val != null && val !== "") {
          payload[key] = val;
          hasField = true;
        }
      };
      assignIfSet("storeroomId", f.storeroomId);
      assignIfSet("financeCategoryId", f.financeCategoryId);
      assignIfSet("materialCategoryId", f.materialCategoryId);
      assignIfSet("isUse", f.isUse);
      assignIfSet("isBilling", f.isBilling);
      assignIfSet("isGz", f.isGz);
      assignIfSet("isFollow", f.isFollow);
      assignIfSet("isProcure", f.isProcure);
      assignIfSet("jcTypeId", f.jcTypeId);
      assignIfSet("isSunshineProcurement", f.isSunshineProcurement);
      return { payload, hasField };
    },
    promptBatchUpdateScope() {
      const selectedCount = this.crossPageSelectedCount || 0;
      const totalCount = Number(this.total) || 0;
      if (selectedCount === 0 && totalCount === 0) {
        this.$modal.msgWarning("当前没有可更新的产品档案");
        return Promise.reject("empty");
      }
      if (selectedCount > 0 && totalCount > 0) {
        return this.$msgbox({
          title: "选择更新范围",
          message: `当前查询共 ${totalCount} 条；已跨页选中 ${selectedCount} 条。请选择要更新的范围：`,
          showCancelButton: true,
          showConfirmButton: true,
          distinguishCancelAndClose: true,
          confirmButtonText: `仅更新选中（${selectedCount}条）`,
          cancelButtonText: `更新查询全部（${totalCount}条）`,
          type: "warning"
        })
          .then(() => "selected")
          .catch((action) => {
            if (action === "cancel") {
              return "all";
            }
            return Promise.reject(action);
          });
      }
      if (selectedCount > 0) {
        return this.$modal
          .confirm(`确认仅更新选中的 ${selectedCount} 条产品档案？`)
          .then(() => "selected");
      }
      return this.$modal
        .confirm(`未勾选记录，确认更新当前查询结果全部 ${totalCount} 条产品档案？`)
        .then(() => "all");
    },
    runBatchUpdate(scope) {
      const { payload, hasField } = this.buildBatchUpdatePatchPayload();
      if (!hasField) {
        this.$modal.msgWarning("请至少选择一项要修改的内容");
        return Promise.reject("no-field");
      }
      const requestBody = { ...payload };
      if (scope === "all") {
        const totalCount = Number(this.total) || 0;
        if (totalCount > 5000) {
          return this.$modal
            .confirm(`当前查询共 ${totalCount} 条，批量修改可能耗时较长，是否继续？`)
            .then(() => {
              requestBody.updateAll = true;
              requestBody.queryCriteria = this.buildMaterialQueryParams(false);
              return batchUpdateMaterial(requestBody);
            });
        }
        requestBody.updateAll = true;
        requestBody.queryCriteria = this.buildMaterialQueryParams(false);
      } else {
        const ids = this.getCrossPageSelectedIds();
        if (!ids || ids.length === 0) {
          this.$modal.msgWarning("请先勾选要批量修改的产品档案");
          return Promise.reject("no-selection");
        }
        requestBody.ids = ids;
      }
      return batchUpdateMaterial(requestBody);
    },
    resetBatchUpdateForm() {
      this.batchUpdateDialog.form = {
        storeroomId: null,
        financeCategoryId: null,
        materialCategoryId: null,
        isUse: null,
        isBilling: null,
        isGz: null,
        isFollow: null,
        isProcure: null,
        jcTypeId: null,
        isSunshineProcurement: null
      };
    },
    submitBatchUpdate() {
      const { hasField } = this.buildBatchUpdatePatchPayload();
      if (!hasField) {
        this.$modal.msgWarning("请至少选择一项要修改的内容");
        return;
      }
      this.promptBatchUpdateScope()
        .then((scope) => {
          this.batchUpdateDialog.loading = true;
          return this.runBatchUpdate(scope);
        })
        .then((res) => {
          this.$modal.msgSuccess((res && res.msg) || "批量修改成功");
          this.batchUpdateDialog.visible = false;
          this.clearCrossPageSelection();
          this.refreshListAfterMutation();
        })
        .catch(() => {})
        .finally(() => {
          this.batchUpdateDialog.loading = false;
        });
    },
    /** 推送档案按钮操作 */
    handlePushArchive() {
      if (!this.queryParams.supplierId) {
        this.$modal.msgWarning('请先选择供应商');
        return;
      }
      this.$modal.confirm('确定要推送该供应商的档案吗？').then(() => {
        this.loading = true;
        pushMaterialArchive(this.queryParams.supplierId).then(response => {
          this.loading = false;
          if (response.code === 200) {
            this.$modal.msgSuccess('推送档案成功');
            this.getList();
          } else {
            this.$modal.msgError(response.msg || '推送档案失败');
          }
        }).catch(() => {
          this.loading = false;
        });
      }).catch(() => {});
    },
    /** 图片上传前验证 */
    beforeImageUpload(file) {
      const isImage = file.type.indexOf('image/') === 0;
      const isLt2M = file.size / 1024 / 1024 < 2;

      if (!isImage) {
        this.$modal.msgError('上传文件只能是图片格式!');
        return false;
      }
      if (!isLt2M) {
        this.$modal.msgError('上传图片大小不能超过 2MB!');
        return false;
      }
      return true;
    },
    /** 图片上传成功 */
    handleImageSuccess(response, file) {
      if (response.code === 200) {
        this.form.imageUrl = response.url || response.data || response.fileName;
        this.$modal.msgSuccess('图片上传成功');
      } else {
        this.$modal.msgError(response.msg || '图片上传失败');
      }
    },
    /** 预览图片 */
    previewImage() {
      this.imagePreviewUrl = this.form.imageUrl;
      this.imagePreviewVisible = true;
    },
    /** 保存图片 */
    saveImage() {
      // 图片已经通过上传保存到 form.imageUrl 中
      // 当用户点击表单的"确定"按钮时，图片URL会随表单一起提交
      this.$modal.msgSuccess('图片已保存，请点击"确定"按钮提交表单');
    },
    /** 删除图片 */
    removeImage() {
      this.$modal.confirm('确定要删除这张图片吗？').then(() => {
        this.form.imageUrl = null;
        this.$modal.msgSuccess('图片已删除');
      }).catch(() => {});
    },
    /** 单价显示：最多三位小数，末尾 0 不补齐 */
    formatPrice4(value) {
      return this.formatPrice(value, '');
    },
    openChargeItemDialog() {
      this.chargeItemDialog.visible = true;
    },
    getChargeItemRowKey(row) {
      return row && row.chargeItemId != null ? String(row.chargeItemId).trim() : null;
    },
    getChargeItemCrossPageSelectedIds() {
      return Object.keys(this.chargeItemDialog.selectedRowMap || {}).map(k => String(k).trim()).filter(Boolean);
    },
    restoreChargeItemPageSelection() {
      const table = this.$refs.chargeItemTable;
      if (!table || !this.chargeItemDialog.list || this.chargeItemDialog.list.length === 0) {
        return;
      }
      this.chargeItemDialog.list.forEach(row => {
        const key = this.getChargeItemRowKey(row);
        if (key && this.chargeItemDialog.selectedRowMap[key]) {
          table.toggleRowSelection(row, true);
        }
      });
    },
    clearChargeItemCrossPageSelection() {
      this.chargeItemDialog.selectedRowMap = {};
      const table = this.$refs.chargeItemTable;
      if (table) {
        table.clearSelection();
      }
    },
    handleChargeItemSelectionChange(selection) {
      const pageKeys = (this.chargeItemDialog.list || [])
        .map(row => this.getChargeItemRowKey(row))
        .filter(Boolean);
      pageKeys.forEach(key => {
        if (this.chargeItemDialog.selectedRowMap[key]) {
          this.$delete(this.chargeItemDialog.selectedRowMap, key);
        }
      });
      (selection || []).forEach(row => {
        const key = this.getChargeItemRowKey(row);
        if (key) {
          this.$set(this.chargeItemDialog.selectedRowMap, key, row);
        }
      });
    },
    resetChargeItemQuery() {
      this.clearChargeItemCrossPageSelection();
      this.chargeItemDialog.query = {
        pageNum: 1,
        pageSize: 10,
        chargeItemId: undefined,
        itemCode: undefined,
        name: undefined,
        speci: undefined,
        valueLevel: undefined
      };
      this.chargeItemDialog.batchValueLevel = undefined;
      this.loadChargeItemList();
    },
    loadChargeItemList() {
      this.chargeItemDialog.loading = true;
      listHisChargeItem(this.chargeItemDialog.query).then(res => {
        const rows = (res && Array.isArray(res.rows)) ? res.rows : [];
        this.chargeItemDialog.list = rows.map(item => ({
          ...item,
          valueLevel: item && item.valueLevel ? String(item.valueLevel) : '2',
          _saving: false
        }));
        this.chargeItemDialog.total = res != null && res.total != null ? Number(res.total) : 0;
        this.$nextTick(() => this.restoreChargeItemPageSelection());
      }).finally(() => {
        this.chargeItemDialog.loading = false;
      });
    },
    handleChargeItemQuery() {
      this.chargeItemDialog.query.pageNum = 1;
      this.clearChargeItemCrossPageSelection();
      this.loadChargeItemList();
    },
    handleChargeItemBatchSave() {
      const chargeItemIds = Array.from(new Set(this.getChargeItemCrossPageSelectedIds()));
      if (!chargeItemIds.length) {
        this.$modal.msgWarning('请先勾选要批量设置的收费项目');
        return;
      }
      if (!this.chargeItemDialog.batchValueLevel) {
        this.$modal.msgWarning('请选择要批量设置的高低值属性');
        return;
      }
      const levelLabel = this.chargeItemValueLevelOptions.find(o => o.value === this.chargeItemDialog.batchValueLevel)?.label || '';
      this.$modal.confirm(`确认将已选 ${chargeItemIds.length} 条收费项目（含跨页）批量设置为「${levelLabel}」？`).then(() => {
        this.chargeItemDialog.batchSaving = true;
        return batchUpdateHisChargeItemValueLevel({
          chargeItemIds,
          valueLevel: this.chargeItemDialog.batchValueLevel
        });
      }).then(res => {
        this.$modal.msgSuccess((res && res.msg) || '批量保存成功');
        this.chargeItemDialog.batchValueLevel = undefined;
        this.clearChargeItemCrossPageSelection();
        this.loadChargeItemList();
      }).catch(() => {}).finally(() => {
        this.chargeItemDialog.batchSaving = false;
      });
    },
    promptSyncGzToChargeItemScope() {
      const selectedCount = this.crossPageSelectedCount || 0;
      const totalCount = Number(this.total) || 0;
      if (selectedCount === 0 && totalCount === 0) {
        this.$modal.msgWarning('当前没有可同步的产品档案，请先搜索');
        return Promise.reject('empty');
      }
      if (selectedCount > 0 && totalCount > 0) {
        return this.$msgbox({
          title: '选择同步范围',
          message: `将把产品档案的「高值/低值」同步到其已对照的 HIS 收费项目。\n当前查询共 ${totalCount} 条；已跨页选中 ${selectedCount} 条。请选择同步范围：`,
          showCancelButton: true,
          showConfirmButton: true,
          distinguishCancelAndClose: true,
          confirmButtonText: `仅同步选中（${selectedCount}条）`,
          cancelButtonText: `同步查询全部（${totalCount}条）`,
          type: 'warning'
        })
          .then(() => 'selected')
          .catch((action) => {
            if (action === 'cancel') {
              return 'all';
            }
            return Promise.reject(action);
          });
      }
      if (selectedCount > 0) {
        return this.$modal
          .confirm(`确认仅将选中的 ${selectedCount} 条产品档案的高低值，同步到其已对照的收费项目？`)
          .then(() => 'selected');
      }
      return this.$modal
        .confirm(`未勾选记录，确认将当前查询结果全部 ${totalCount} 条产品档案的高低值，同步到其已对照的收费项目？`)
        .then(() => 'all');
    },
    runSyncGzToChargeItem(scope) {
      const requestBody = {};
      if (scope === 'all') {
        const totalCount = Number(this.total) || 0;
        if (totalCount > 5000) {
          return this.$modal
            .confirm(`当前查询共 ${totalCount} 条，同步可能耗时较长，是否继续？`)
            .then(() => {
              requestBody.syncAll = true;
              requestBody.queryCriteria = this.buildMaterialQueryParams(false);
              return syncMaterialValueLevelToHisChargeItem(requestBody);
            });
        }
        requestBody.syncAll = true;
        requestBody.queryCriteria = this.buildMaterialQueryParams(false);
      } else {
        const materialIds = this.getCrossPageSelectedIds();
        if (!materialIds || materialIds.length === 0) {
          this.$modal.msgWarning('请先勾选要同步的产品档案');
          return Promise.reject('no-selection');
        }
        requestBody.materialIds = materialIds;
      }
      return syncMaterialValueLevelToHisChargeItem(requestBody);
    },
    formatSyncGzResultMessage(res) {
      const d = res && res.data;
      let tip = (res && res.msg) || '同步完成';
      if (d) {
        const parts = [];
        if (d.updatedCount != null) parts.push(`更新收费项目 ${d.updatedCount} 条`);
        if (d.skippedNoBind > 0) parts.push(`未对照收费项目 ${d.skippedNoBind} 条`);
        if (d.skippedInvalidGz > 0) parts.push(`高低值无效 ${d.skippedInvalidGz} 条`);
        if (parts.length) tip += '（' + parts.join('，') + '）';
      }
      return tip;
    },
    handleSyncGzToChargeItem() {
      this.promptSyncGzToChargeItemScope()
        .then((scope) => {
          this.syncGzToChargeItemLoading = true;
          return this.runSyncGzToChargeItem(scope);
        })
        .then(res => {
          this.$modal.msgSuccess(this.formatSyncGzResultMessage(res));
          if (this.crossPageSelectedCount > 0) {
            this.clearCrossPageSelection();
          }
          this.refreshListAfterMutation();
        })
        .catch(() => {})
        .finally(() => {
          this.syncGzToChargeItemLoading = false;
        });
    },
    handleFetchChargeItem() {
      this.chargeItemDialog.fetching = true;
      fetchHisChargeItemMirror().then(res => {
        this.$modal.msgSuccess((res && res.msg) || '抓取成功');
        this.loadChargeItemList();
      }).finally(() => {
        this.chargeItemDialog.fetching = false;
      });
    },
    async handleExportChargeItem() {
      this.chargeItemDialog.exporting = true;
      try {
        const blobData = await exportHisChargeItem(this.chargeItemDialog.query);
        const blob = blobData instanceof Blob
          ? blobData
          : new Blob([blobData], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const fileName = `收费项目维护_${new Date().getTime()}.xlsx`;
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
        this.$modal.msgSuccess('下载成功');
      } catch (e) {
        this.$modal.msgError((e && e.message) || '下载失败');
      } finally {
        this.chargeItemDialog.exporting = false;
      }
    },
    saveChargeItemValueLevel(row) {
      const chargeItemId = row && row.chargeItemId != null ? String(row.chargeItemId).trim() : '';
      if (!chargeItemId || !row.valueLevel) {
        this.$modal.msgWarning('收费项ID或高低值属性不能为空');
        return;
      }
      row._saving = true;
      updateHisChargeItemValueLevel({
        chargeItemId,
        valueLevel: row.valueLevel
      }).then(res => {
        this.$modal.msgSuccess((res && res.msg) || '保存成功');
      }).finally(() => {
        row._saving = false;
      });
    }
  }
};
</script>

<style scoped>
.zq-edit-hint {
  margin-bottom: 12px;
}
.zq-material-limited-edit ::v-deep .el-form-item:not(.zq-editable-field) .el-input,
.zq-material-limited-edit ::v-deep .el-form-item:not(.zq-editable-field) .el-input__inner,
.zq-material-limited-edit ::v-deep .el-form-item:not(.zq-editable-field) .el-select,
.zq-material-limited-edit ::v-deep .el-form-item:not(.zq-editable-field) .el-switch,
.zq-material-limited-edit ::v-deep .el-form-item:not(.zq-editable-field) .el-radio-group,
.zq-material-limited-edit ::v-deep .el-form-item:not(.zq-editable-field) .el-checkbox,
.zq-material-limited-edit ::v-deep .el-form-item:not(.zq-editable-field) .el-textarea {
  pointer-events: none;
}
.zq-material-limited-edit ::v-deep .el-form-item:not(.zq-editable-field) .el-input__inner,
.zq-material-limited-edit ::v-deep .el-form-item:not(.zq-editable-field) .el-textarea__inner {
  background-color: #f5f7fa;
  cursor: not-allowed;
}
.zq-material-limited-modal .image-tab-content .material-image-preview-large .image-overlay {
  pointer-events: none;
}
.charge-item-batch-hint {
  line-height: 32px;
  font-size: 13px;
  color: #606266;
}
::v-deep .local-modal-mask{
  position: absolute;
  left: 0; top: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.3);
  /* 低于左侧悬浮菜单 MegaMenuPanel(z-index:2000)，避免挡住菜单 */
  z-index: 1000;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 8px;
  box-sizing: border-box;
}

/* 新增导入：对齐到货验收 apply 弹窗（四周 8px 灰边 + 圆角白卡片） */
::v-deep .local-modal-mask.material-import-mask{
  left: -8px;
  right: -8px;
  top: -8px;
  bottom: -8px;
  width: auto;
  align-items: stretch;
  justify-content: stretch;
  padding: 8px;
  background: rgba(0,0,0,0.35);
  overflow: hidden;
  z-index: 1000;
}
::v-deep .local-modal-mask.material-import-mask > .local-modal-content.material-import-content,
::v-deep .local-modal-mask.material-import-mask .local-modal-content.apply-modal-root-content{
  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
  min-height: 0 !important;
  height: 100% !important;
  max-height: 100% !important;
  margin: 0 !important;
  border-radius: 6px !important;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
  padding: 0 !important;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}
/* 标题栏对齐到货验收；说明文字跟在标题后 */
::v-deep .local-modal-mask.material-import-mask .modal-header{
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 8px !important;
  margin: 0 !important;
  width: 100% !important;
  min-height: 40px;
  border-bottom: 1px solid #EBEEF5;
  background: #EBEEF5;
  border-radius: 6px 6px 0 0;
  flex-shrink: 0;
  box-sizing: border-box;
  gap: 8px;
}
::v-deep .local-modal-mask.material-import-mask .modal-header .modal-title{
  flex-shrink: 0;
  white-space: nowrap;
}
::v-deep .local-modal-mask.material-import-mask .material-import-body{
  flex: 1;
  min-height: 0;
  padding: 8px 12px 6px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
/* 导入弹窗：压缩底部分页留白；横向滚动条压过左侧固定列并下移 */
::v-deep .local-modal-mask.material-import-mask .material-import-pagination{
  flex-shrink: 0 !important;
  padding: 4px 4px 0 !important;
  min-height: 36px !important;
  margin: 0 !important;
  overflow: visible !important;
}
::v-deep .local-modal-mask.material-import-mask .material-import-pagination .el-pagination .el-pager li,
::v-deep .local-modal-mask.material-import-mask .material-import-pagination .el-pagination .btn-prev,
::v-deep .local-modal-mask.material-import-mask .material-import-pagination .el-pagination .btn-next{
  min-width: 28px !important;
  height: 28px !important;
  line-height: 28px !important;
  font-size: 13px !important;
  font-weight: 400 !important;
}
::v-deep .local-modal-mask.material-import-mask .material-import-table-wrap .el-table__body-wrapper{
  z-index: 3 !important;
  padding-bottom: 12px !important;
}
::v-deep .local-modal-mask.material-import-mask .material-import-table-wrap .el-table__fixed,
::v-deep .local-modal-mask.material-import-mask .material-import-table-wrap .el-table__fixed-right{
  height: auto !important;
  bottom: 22px !important;
}
::v-deep .local-modal-mask.material-import-mask .material-import-table-wrap .el-table td.is-center > .cell{
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  text-align: center !important;
}
::v-deep .local-modal-mask.material-import-mask .apply-modal-toolbar.list-toolbar{
  display: flex !important;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 0 0 6px !important;
  padding: 4px 0 !important;
  width: 100%;
  box-sizing: border-box;
  border-top: none !important;
  border-bottom: 1px solid #e8ecf1;
}
::v-deep .local-modal-mask.material-import-mask .apply-modal-toolbar .list-toolbar-left{
  display: inline-flex !important;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  flex: 1;
  min-width: 0;
}
::v-deep .local-modal-mask.material-import-mask .material-import-body{
  padding-top: 6px !important;
  padding-bottom: 2px !important;
}
::v-deep .local-modal-mask.material-import-mask .material-import-table-wrap .el-table th > .cell{
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 36px !important;
  line-height: 20px !important;
}
::v-deep .local-modal-mask.material-import-mask .material-import-table-wrap .el-table .caret-wrapper{
  height: 34px !important;
  width: 24px !important;
  flex-shrink: 0;
  vertical-align: middle !important;
  margin-top: 0 !important;
}
::v-deep .local-modal-mask.material-import-mask .apply-modal-detail-title{
  font-size: 14px;
  font-weight: 600;
  color: #334155;
  margin-right: 4px;
  line-height: 32px;
}
.app-container.material-page-container.is-modal-open {
  padding-bottom: 0 !important;
}

::v-deep .material-page-container .local-modal-mask.material-modal-mask{
  position: absolute;
  padding: 0;
  align-items: stretch;
  justify-content: stretch;
  background: transparent;
}

::v-deep .local-modal-content{
  position: relative;
  z-index: 1001;
}
::v-deep .local-modal-content{
  background: #fff;
  border-radius: 6px;
  min-width: 600px;
  max-width: 98vw;
  max-height: 98vh;
  overflow: visible;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  display: flex;
  flex-direction: column;
}

::v-deep .local-modal-content.material-modal-content{
  width: min(1440px, calc(100vw - 80px));
  min-width: 720px;
  max-width: 1440px;
  height: calc(100vh - 64px);
  min-height: 0;
  max-height: calc(100vh - 64px);
  background: #fff;
  padding: 0;
  border-radius: 8px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.28);
  overflow: hidden;
}

::v-deep .local-modal-content.material-modal-content > .material-detail-tabs{
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

::v-deep .local-modal-content.material-modal-content > .material-detail-tabs > .el-tabs__header{
  flex-shrink: 0;
  margin: 0;
  position: sticky;
  top: 0;
  background: #fff;
  z-index: 10;
  padding: 0 16px;
  border-bottom: 1px solid #E5E6EB;
}

::v-deep .local-modal-content.material-modal-content > .material-detail-tabs > .el-tabs__content{
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 0;
  background: #F5F7FA;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

::v-deep .local-modal-content.material-modal-content > .material-detail-tabs > .el-tabs__content::-webkit-scrollbar{
  display: none;
}

.material-tab-pane-body {
  padding: 4px 16px 12px;
}

.material-tab-pane-body > .material-detail-card:first-child,
.material-tab-pane-body > .el-form > .material-detail-card:first-child,
.material-tab-pane-body > .el-form > .el-alert + .material-detail-card {
  margin-top: 0;
}

.material-detail-tabs .el-tabs__nav-wrap::after {
  display: none;
}

.material-detail-tabs .el-tabs__active-bar {
  display: none;
}

.material-detail-tabs .el-tabs__item {
  height: 36px;
  line-height: 36px;
  padding: 0 20px;
  color: #909399;
  background: #fff;
  border-bottom: 2px solid transparent;
  transition: background-color 0.2s, color 0.2s;
}

.material-detail-tabs .el-tabs__item:hover {
  color: #606266;
  background: #F5F7FA;
}

.material-detail-tabs .el-tabs__item.is-active {
  color: #2563EB;
  background: #EFF6FF;
  border-bottom-color: #2563EB;
}

.material-tab-label {
  display: inline-block;
}

.material-detail-card {
  background: #fff;
  border-radius: 6px;
  margin-bottom: 8px;
  border: 1px solid #E5E6EB;
  overflow: hidden;
}

.material-detail-card:last-child {
  margin-bottom: 0;
}

.material-detail-card__header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: #EFF6FF;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  border-bottom: 1px solid #E5E6EB;
}

.material-detail-card__header i {
  color: #2563EB;
  font-size: 16px;
}

.material-detail-card__body {
  padding: 12px 16px 8px;
}

/* 收紧分区卡片之间的垂直留白：去掉末行表单项默认底边距 */
.material-form-grid > .material-detail-card .material-detail-card__body > .el-row:last-child .el-form-item,
.material-form-grid > .el-row > .el-col > .material-detail-card .material-detail-card__body > .el-row:last-child .el-form-item,
.material-form-grid > .el-row > .el-col > .material-detail-card .his-compare-content > .el-row:last-child .el-form-item,
.material-form-grid > .el-row > .el-col > .material-detail-card .hrp-compare-content > .el-row:last-child .el-form-item,
.material-form-grid > .el-row > .el-col > .material-detail-card .sunshine-platform-content > .el-row:last-child .el-form-item {
  margin-bottom: 0;
}

.material-form-grid .el-row .el-col-4,
.material-form-grid .el-row .el-col-5,
.material-form-grid .el-row .el-col-7 {
  width: 50%;
  flex: 0 0 50%;
  max-width: 50%;
}

.material-six-col-grid {
  overflow-x: auto;
  overflow-y: hidden;
}

.material-six-col-grid .el-row {
  flex-wrap: nowrap !important;
}

.material-form-grid .material-six-col-grid .el-row .el-col-4 {
  width: 16.66666667%;
  flex: 0 0 16.66666667%;
  max-width: 16.66666667%;
}

.material-form-grid .focus18-material-grid .el-row .el-col-8 {
  width: 33.33333333%;
  flex: 0 0 33.33333333%;
  max-width: 33.33333333%;
}

.focus18-material-grid .el-form-item__label {
  white-space: nowrap;
}

.material-six-col-grid .el-form-item__label {
  padding-right: 4px;
  font-size: 12px;
  line-height: 1.3;
}

.material-six-col-grid .el-form-item {
  margin-bottom: 6px;
}

::v-deep .material-modal-content .modal-header.material-modal-header{
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 !important;
  width: 100% !important;
  max-width: none !important;
  box-sizing: border-box;
  padding: 8px 16px !important;
  background: var(--spd-side-theme, #1c2430) !important;
  border: none;
  border-bottom: 1px solid var(--spd-side-theme, #1c2430) !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  flex-shrink: 0;
  min-height: 48px;
  position: relative;
  z-index: 2;
}
::v-deep .material-modal-content .modal-header.material-modal-header .modal-title{
  color: var(--spd-side-theme-on, #fff);
}
::v-deep .material-modal-content .modal-header.material-modal-header .close-btn.material-modal-close-btn,
::v-deep .material-modal-content .modal-header.material-modal-header .close-btn.material-modal-close-btn span{
  border: none !important;
  background: transparent !important;
  color: #fff !important;
  opacity: 0.95;
  padding: 0 6px !important;
  height: 22px !important;
  min-height: 22px !important;
  min-width: auto !important;
  line-height: 22px !important;
  font-size: 14px !important;
}
::v-deep .material-modal-content .modal-header.material-modal-header .close-btn.material-modal-close-btn:hover,
::v-deep .material-modal-content .modal-header.material-modal-header .close-btn.material-modal-close-btn:focus,
::v-deep .material-modal-content .modal-header.material-modal-header .close-btn.material-modal-close-btn:hover span,
::v-deep .material-modal-content .modal-header.material-modal-header .close-btn.material-modal-close-btn:focus span{
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
  opacity: 1;
}

::v-deep .material-modal-header-actions{
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

::v-deep .material-modal-header-btn{
  border-radius: 6px;
  min-width: 72px;
}

::v-deep .material-modal-header-btn--secondary{
  color: #606266;
  background: #fff;
  border: 1px solid #DCDFE6;
}

::v-deep .material-modal-header-btn--secondary:hover,
::v-deep .material-modal-header-btn--secondary:focus{
  color: #2563EB;
  border-color: #BFDBFE;
  background: #EFF6FF;
}

::v-deep .material-modal-header .material-modal-close-btn{
  border-radius: 4px;
  min-width: auto !important;
}

::v-deep .local-modal-content.material-modal-content > .el-tabs{
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

::v-deep .local-modal-content.material-modal-content > .el-tabs > .el-tabs__header{
  flex-shrink: 0;
  margin: 0;
  position: sticky;
  top: 0;
  background: #fff;
  z-index: 10;
  padding: 0 20px;
}

::v-deep .local-modal-content.material-modal-content > .el-tabs > .el-tabs__content{
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding-top: 0;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

::v-deep .local-modal-content.material-modal-content > .el-tabs > .el-tabs__content::-webkit-scrollbar{
  display: none;
}

::v-deep .local-modal-content.material-modal-content > .el-tabs > .el-tabs__content .el-form{
  padding-top: 0;
}

::v-deep .modal-header{
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  border-bottom: 1px solid #E5E6EB;
  background: #fff;
  flex-shrink: 0;
  min-height: 48px;
  margin: -24px -24px 16px -24px;
  border-radius: 6px 6px 0 0;
  position: relative;
  z-index: 1;
  width: calc(100% + 48px);
  box-sizing: border-box;
}

::v-deep .material-modal-content .modal-header{
  margin: 0;
  width: 100%;
}

::v-deep .modal-title{
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}

::v-deep .close-btn{
  border: none;
  background: transparent;
}

::v-deep .close-btn:hover{
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
}
.app-container > .el-form .el-row {
  margin-bottom: 0px;
}

.app-container > .el-form .el-row:last-child {
  margin-bottom: 0;
}

.app-container > .el-form .el-form-item {
  margin-bottom: 0;
}

/* 减小查询条件表单项的内边距 */
.form-fields-container .el-form-item {
  margin-bottom: 6px !important;
  padding: 0 !important;
}

/* 末行保留与其它行一致的底边距，避免日期框底边贴住卡片边 */
.material-page-container .form-fields-container .el-row:last-child .el-form-item {
  margin-bottom: 6px !important;
}

.form-fields-container .el-form-item__content {
  line-height: 32px !important;
}

/* 查询区输入框恢复 Element small 默认高度（32px），不要压矮；日期框勿裁底边 */
.form-fields-container .el-input,
.form-fields-container .el-select .el-input,
.form-fields-container .el-date-editor {
  height: 32px !important;
}
.form-fields-container .el-date-editor {
  overflow: visible !important;
}
.form-fields-container .el-input__inner {
  height: 32px !important;
  line-height: 32px !important;
  box-sizing: border-box !important;
}

.form-fields-container .el-select .el-input__inner {
  height: 32px !important;
  line-height: 32px !important;
}

.form-fields-container .el-date-editor .el-input__inner {
  height: 32px !important;
  line-height: 32px !important;
}

.form-fields-container .el-date-editor .el-input__prefix,
.form-fields-container .el-date-editor .el-input__suffix {
  line-height: 32px !important;
}

.form-fields-container .el-form-item__label {
  padding-bottom: 0 !important;
  line-height: 32px !important;
}

/* 第一行查询条件左对齐紧凑布局 */
.app-container > .el-form .query-row-left .el-col {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
}

.app-container > .el-form .query-row-left .query-item-inline {
  display: inline-block;
  margin-right: 16px;
  margin-bottom: 0;
  vertical-align: top;
}

.app-container > .el-form .query-row-left .query-item-inline:last-child {
  margin-right: 0;
}

/* 统一控制查询条件输入框宽度 */
.app-container > .el-form .query-row-left .query-item-inline .el-input {
  width: 180px;
}

.app-container > .el-form .query-row-left .query-item-inline .query-select-wrapper,
.app-container > .el-form .query-row-first .query-item-inline .query-select-wrapper {
  width: 180px;
  display: inline-block;
}

.app-container > .el-form .query-row-second .query-item-inline .query-select-wrapper {
  width: 180px;
  display: inline-block;
}

.app-container > .el-form .query-row-left .query-item-inline .query-select-wrapper.query-select-wrapper-small,
.app-container > .el-form .query-row-first .query-item-inline .query-select-wrapper.query-select-wrapper-small {
  width: 150px !important;
  max-width: 150px !important;
}

.app-container > .el-form .query-row-second .query-item-inline .query-select-wrapper.query-select-wrapper-small {
  width: 100px !important;
  max-width: 100px !important;
}

.app-container > .el-form .query-row-left .query-item-inline .query-select-wrapper > *,
.app-container > .el-form .query-row-first .query-item-inline .query-select-wrapper > *,
.app-container > .el-form .query-row-second .query-item-inline .query-select-wrapper > *,
.app-container > .el-form .query-row-third .query-item-inline .query-select-wrapper > * {
  width: 100%;
}

.app-container > .el-form .query-row-first .query-item-inline .query-select-wrapper.query-select-wrapper-small > *,
.app-container > .el-form .query-row-second .query-item-inline .query-select-wrapper.query-select-wrapper-small > *,
.app-container > .el-form .query-row-third .query-item-inline .query-select-wrapper.query-select-wrapper-small > * {
  width: 100% !important;
}

.app-container > .el-form .query-row-left .query-item-inline .el-select {
  width: 150px;
}

.app-container > .el-form .query-row-first .query-item-inline .query-select-wrapper.query-select-wrapper-small .el-select,
.app-container > .el-form .query-row-first .query-item-inline .query-select-wrapper-small .el-select {
  width: 150px !important;
}

.app-container > .el-form .query-row-second .query-item-inline .query-select-wrapper.query-select-wrapper-small,
.app-container > .el-form .query-row-third .query-item-inline .query-select-wrapper.query-select-wrapper-small {
  width: 100px !important;
  max-width: 100px !important;
  min-width: 100px !important;
}

.app-container > .el-form .query-row-second .query-item-inline .query-select-wrapper.query-select-wrapper-small .el-select,
.app-container > .el-form .query-row-second .query-item-inline .query-select-wrapper-small .el-select,
.app-container > .el-form .query-row-second .query-item-inline .query-select-wrapper.query-select-wrapper-small > .el-select,
.app-container > .el-form .query-row-second .query-item-inline .query-select-wrapper-small > .el-select,
.app-container > .el-form .query-row-third .query-item-inline .query-select-wrapper.query-select-wrapper-small .el-select,
.app-container > .el-form .query-row-third .query-item-inline .query-select-wrapper-small .el-select,
.app-container > .el-form .query-row-third .query-item-inline .query-select-wrapper.query-select-wrapper-small > .el-select,
.app-container > .el-form .query-row-third .query-item-inline .query-select-wrapper-small > .el-select {
  width: 100% !important;
  max-width: 100% !important;
}

.app-container > .el-form .query-row-second .query-item-inline .query-select-wrapper.query-select-wrapper-small .el-input__inner,
.app-container > .el-form .query-row-second .query-item-inline .query-select-wrapper-small .el-input__inner,
.app-container > .el-form .query-row-third .query-item-inline .query-select-wrapper.query-select-wrapper-small .el-input__inner,
.app-container > .el-form .query-row-third .query-item-inline .query-select-wrapper-small .el-input__inner {
  width: 100% !important;
  max-width: 100% !important;
}

/* 第二行日期范围布局 */
.app-container > .el-form .query-row-second {
  position: relative;
}

/* 第三行字段间距调整 - 状态、高值、跟台更紧凑 */
.app-container > .el-form .query-row-third .query-item-inline {
  margin-right: 8px !important;
  display: inline-block;
  vertical-align: top;
}

.app-container > .el-form .query-row-third .query-item-inline:last-child {
  margin-right: 0 !important;
}

/* 确保日期和注册证号在同一行 */
.app-container > .el-form .query-row-third .el-form-item {
  white-space: nowrap;
  display: inline-block !important;
  vertical-align: top;
  margin-right: 8px !important;
  margin-bottom: 0 !important;
}

.app-container > .el-form .query-row-third .el-form-item .el-form-item__content {
  display: inline-flex !important;
  align-items: center;
  flex-wrap: nowrap;
}

/* 日期字段特殊样式 */
.app-container > .el-form .query-row-third .query-item-date {
  display: inline-block !important;
}

.app-container > .el-form .query-row-third .query-item-date .el-form-item__content {
  display: inline-flex !important;
  align-items: center;
  white-space: nowrap;
}

/* 高值和跟台字段更紧凑 */
.app-container > .el-form .query-row-third .query-item-compact,
.app-container > .el-form .query-row-fourth .query-item-compact {
  margin-right: 4px !important;
}

.app-container > .el-form .query-row-third .query-item-compact + .query-item-compact,
.app-container > .el-form .query-row-fourth .query-item-compact + .query-item-compact {
  margin-left: 0 !important;
}

/* 第四行字段样式 */
.app-container > .el-form .query-row-fourth .query-item-inline {
  margin-right: 8px !important;
  display: inline-block;
  vertical-align: top;
}

.app-container > .el-form .query-row-fourth .query-item-inline:last-child {
  margin-right: 0 !important;
}

/* 确保日期的两个日期选择器在同一行 */
.app-container > .el-form .query-row-second .el-form-item {
  white-space: nowrap;
}

.app-container > .el-form .query-row-second .el-form-item .el-form-item__content {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}

/* 页面四周留白：上下左右均为 8px，避免翻页底部视觉空隙偏大 */
.material-page-container.app-container {
  position: relative;
  padding-top: 8px !important;
  padding-bottom: 8px !important;
  padding-left: 8px !important;
  padding-right: 8px !important;
}

/* 翻页：覆盖 ruoyi/全局 margin、height:25px、绝对定位；上下留白由 wrap 的 8px 控制 */
.material-page-container .material-pagination-wrap .pagination-container,
.material-page-container .pagination-container {
  position: relative !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  transform: none !important;
  display: block !important;
  overflow: visible !important;
  box-sizing: border-box !important;
  background: transparent !important;
}

.material-page-container .material-pagination-wrap .pagination-container .el-pagination,
.material-page-container .pagination-container .el-pagination {
  position: static !important;
  right: auto !important;
  top: auto !important;
  bottom: auto !important;
  margin: 0 !important;
  padding: 0 !important;
}

/* 查询容器样式 */
.query-container {
  margin-top: 0;
  margin-bottom: 4px;
}

/* 日期：刚好显示完整 yyyy-MM-dd（含日历图标） */
.material-page-container .query-item-date .query-date-picker.el-date-editor,
.material-page-container .query-item-date .query-date-picker.el-input {
  width: 130px !important;
}

.material-page-container .form-fields-container .el-date-editor .el-input__prefix,
.material-page-container .form-fields-container .el-date-editor .el-input__suffix {
  display: flex;
  align-items: center;
}

.material-page-container .query-row-second {
  margin-bottom: 0;
  margin-top: 4px;
  padding-top: 6px;
  border-top: 1px solid #eef2f7;
}
.material-page-container .query-row-second-inner {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  overflow-x: auto;
  overflow-y: hidden;
  width: 100%;
  gap: 2px;
}
.material-page-container .query-row-second-inner .query-item-inline {
  flex-shrink: 0;
  margin-right: 6px;
  margin-bottom: 0;
}

/* 多选下拉强制单行，不撑高；高度保持 32px */
.material-page-container .form-fields-container .el-select--multiple .el-select__tags {
  flex-wrap: nowrap !important;
  overflow: hidden;
  white-space: nowrap;
  max-width: calc(100% - 30px);
  height: 28px !important;
  display: flex !important;
  align-items: center;
  top: 50% !important;
  transform: translateY(-50%);
}
.material-page-container .form-fields-container .el-select--multiple .el-select__tags > span {
  display: inline-flex !important;
  flex-wrap: nowrap !important;
  align-items: center;
  max-width: 100%;
  overflow: hidden;
}
.material-page-container .form-fields-container .el-select--multiple .el-tag {
  max-width: 88px;
  height: 20px !important;
  line-height: 18px !important;
  margin: 0 0 0 6px !important;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-shrink: 1;
}
.material-page-container .form-fields-container .el-select--multiple .el-select__input {
  margin-left: 6px !important;
  max-width: 40px !important;
  height: 28px !important;
}
.material-page-container .form-fields-container .el-select--multiple .el-input__inner,
.material-page-container .form-fields-container .el-select--multiple .el-input {
  height: 32px !important;
  min-height: 32px !important;
}
.material-page-container .form-fields-container .el-select--multiple .el-input__inner {
  line-height: 32px !important;
}
.material-page-container .form-fields-container .query-select-multi-fix .el-select {
  width: 100%;
}

/* 表格列内容强制单行显示（不换行），超出省略号 + tooltip */
.material-page-container .el-table .cell {
  white-space: nowrap !important;
  overflow: hidden;
  text-overflow: ellipsis;
}
.material-page-container .el-table th .cell {
  white-space: nowrap !important;
}

/* 某些列单元格里可能嵌套了 span/div，这里也强制不换行（解决“生产厂家仍换行”） */
.material-page-container .el-table .cell * {
  white-space: nowrap !important;
}

/* 行高统一，确保「序号」与「耗材编码」视觉同一行 */
.material-page-container .el-table td,
.material-page-container .el-table th {
  padding-top: 6px !important;
  padding-bottom: 6px !important;
}
.material-page-container .el-table td .cell,
.material-page-container .el-table th .cell {
  line-height: 22px !important;
}

/* 让单元格内容垂直居中（参考「序号」列的观感） */
.material-page-container .el-table td .cell {
  display: flex;
  align-items: center;
  min-height: 22px;
  width: 100%;
  box-sizing: border-box;
}
.material-page-container .el-table td .cell > * {
  min-width: 0; /* 配合省略号 */
}

/* 查询条件容器：白底卡片；内部对齐为主，外壳强度保持 */
.form-fields-container {
  background: #fff;
  padding: 12px 14px 14px;
  border-radius: 10px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 16px rgba(15, 23, 42, 0.04);
  border: 1px solid #e8ecf1;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  overflow: visible;
}
.material-page-container .material-toolbar-row {
  margin-top: 0 !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  display: flex !important;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  row-gap: 8px;
}

.material-page-container .material-toolbar-left {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.material-page-container .material-toolbar-row > .el-col {
  width: auto !important;
  max-width: none !important;
  flex: 0 0 auto;
  float: none !important;
}

.material-page-container .material-toolbar-divider {
  display: none;
}

/* 顶部查询条件：框内上下对齐（内容区统一居中） */
.material-page-container .form-fields-container .el-form-item__content {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
}
.material-page-container .form-fields-container .el-form-item__label {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
}

/* 图片容器样式 */
.material-image-container {
  cursor: pointer;
  position: relative;
}

.material-image-preview {
  width: 120px;
  height: 120px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
  position: relative;
  background-color: #f5f7fa;
}

.material-image-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.material-image-preview .image-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  opacity: 0;
  transition: opacity 0.3s;
}

.material-image-preview:hover .image-overlay {
  opacity: 1;
}

.material-image-preview .image-overlay i {
  color: #fff;
  font-size: 20px;
  cursor: pointer;
  padding: 5px;
}

.material-image-preview .image-overlay i:hover {
  color: #2563eb;
}

.material-image-placeholder {
  width: 120px;
  height: 120px;
  border: 2px dashed #dcdfe6;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: #fafafa;
  cursor: pointer;
  transition: border-color 0.3s;
}

.material-image-placeholder:hover {
  border-color: #2563eb;
}

.material-image-placeholder i {
  font-size: 28px;
  color: #8c939d;
}

/* 图片视图内容区域 */
.image-tab-content {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}

/* 大尺寸图片预览 */
.material-image-preview-large {
  width: 300px;
  height: 300px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
  position: relative;
  background-color: #f5f7fa;
  cursor: pointer;
}

.material-image-preview-large img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  cursor: pointer;
}

.material-image-preview-large .image-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  opacity: 0;
  transition: opacity 0.3s;
}

.material-image-preview-large:hover .image-overlay {
  opacity: 1;
}

.material-image-preview-large .image-overlay i {
  color: #fff;
  font-size: 28px;
  cursor: pointer;
  padding: 10px;
  background-color: rgba(0, 0, 0, 0.3);
  border-radius: 50%;
}

.material-image-preview-large .image-overlay i:hover {
  color: #2563eb;
  background-color: rgba(64, 158, 255, 0.5);
}

/* 大尺寸占位符 */
.material-image-placeholder-large {
  width: 300px;
  height: 300px;
  border: 2px dashed #dcdfe6;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: #fafafa;
  cursor: pointer;
  transition: border-color 0.3s;
}

.material-image-placeholder-large:hover {
  border-color: #2563eb;
}

.material-image-placeholder-large i {
  font-size: 48px;
  color: #8c939d;
}

/* 旧 square 容器样式已并入下方非 scoped 开关规则，避免 left/margin 与半宽贴边两套定位冲突闪烁 */

::v-deep .material-modal-content ::v-deep .switch-container--square .switch-row-single {
  gap: 10px;
  justify-content: flex-start;
}

::v-deep .material-modal-content ::v-deep .switch-container--square .switch-row-single .el-form-item {
  margin-right: 0 !important;
}

::v-deep .material-modal-content ::v-deep .switch-container--square .switch-row-single .switch-with-label-left {
  gap: 6px;
}

::v-deep .material-modal-content ::v-deep .switch-container--square .switch-row-single .switch-label {
  min-width: unset;
}

.period-date-col {
  overflow: visible;
  position: relative;
  z-index: 2;
}

.period-date-col ::v-deep .el-form-item__content {
  overflow: visible;
}

.period-date-longterm-wrap {
  display: block;
  position: relative;
  width: 100%;
}

.period-date-longterm-wrap .period-date-picker.el-date-editor {
  width: 100% !important;
  min-width: 0;
}

.period-date-longterm-wrap .period-longterm-btn {
  position: absolute;
  left: calc(100% + 4px);
  top: 50%;
  transform: translateY(-50%);
  margin: 0;
  white-space: nowrap;
  z-index: 3;
}
</style>

<style>
/* 非scoped样式，确保弹窗宽度生效 */

/* 耗材编辑弹窗：限制在本页内容框架内（不盖侧栏/顶栏），压过 assets/styles/modal.css */
.material-page-container .local-modal-mask.material-modal-mask {
  position: absolute !important;
  left: 0 !important;
  top: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  padding: 0 !important;
  width: auto !important;
  max-width: none !important;
  align-items: stretch !important;
  justify-content: stretch !important;
  background: transparent !important;
}
.material-page-container .local-modal-mask.material-modal-mask > .local-modal-content.material-modal-content {
  width: 100% !important;
  min-width: 0 !important;
  max-width: none !important;
  height: 100% !important;
  min-height: 0 !important;
  max-height: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  padding: 0 !important;
  overflow: hidden !important;
  background: #fff !important;
  display: flex !important;
  flex-direction: column !important;
}
.material-page-container .material-modal-content .modal-header.material-modal-header {
  margin: 0 !important;
  width: 100% !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  border-top: none !important;
}

/* 仅改标签字色为红色，不改变必填校验逻辑（须非 scoped，才能命中 Element 内部 label） */
.material-modal-content .material-label-hint-red > .el-form-item__label,
.material-modal-content .el-form-item.material-label-hint-red .el-form-item__label {
  color: #EF4444 !important;
}

/* 基础档案区：统一输入框/下拉高度，与供应商等控件一致 */
.material-modal-content .material-six-col-grid .el-input:not(.el-textarea) .el-input__inner,
.material-modal-content .material-six-col-grid .el-select .el-input__inner,
.material-modal-content .material-six-col-grid .el-date-editor .el-input__inner {
  height: 36px !important;
  line-height: 36px !important;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.material-modal-content .material-six-col-grid .el-select,
.material-modal-content .material-six-col-grid .el-select .el-input,
.material-modal-content .material-six-col-grid .el-date-editor.el-input {
  width: 100%;
}

/* 产品档案输入框：悬停/聚焦蓝色发光 */
.material-modal-content .material-detail-card .el-input__inner:hover,
.material-modal-content .material-detail-card .el-textarea__inner:hover,
.material-modal-content .material-detail-card .el-range-editor.el-input__inner:hover,
.material-modal-content .material-detail-card .el-select:hover .el-input__inner,
.material-modal-content .material-detail-card .el-autocomplete:hover .el-input__inner,
.material-modal-content .material-detail-card .el-date-editor:hover.el-input__inner,
.material-modal-content .material-detail-card .el-date-editor:hover .el-input__inner {
  border-color: #60a5fa !important;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.22) !important;
}
.material-modal-content .material-detail-card .el-input__inner:focus,
.material-modal-content .material-detail-card .el-textarea__inner:focus,
.material-modal-content .material-detail-card .el-range-editor.is-active,
.material-modal-content .material-detail-card .el-select .el-input.is-focus .el-input__inner,
.material-modal-content .material-detail-card .el-date-editor.is-active.el-input__inner,
.material-modal-content .material-detail-card .el-date-editor.is-active .el-input__inner {
  border-color: #3b82f6 !important;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.28) !important;
}

/* 注册证有效期：日期框与单价同宽；「长期」缩小后挂在输入框后面 */
.material-modal-content .material-detail-card--period-hang {
  overflow: visible !important;
}
.material-modal-content .material-detail-card--period-hang .material-detail-card__body {
  overflow: visible !important;
}
.material-modal-content .period-date-col {
  overflow: visible !important;
  position: relative;
  z-index: 2;
}
.material-modal-content .period-date-col .el-form-item__content {
  overflow: visible !important;
}
.material-modal-content .period-date-longterm-wrap {
  display: block !important;
  width: 100%;
  position: relative;
}
.material-modal-content .period-date-longterm-wrap .period-date-picker.el-date-editor,
.material-modal-content .period-date-longterm-wrap .period-date-picker.el-date-editor.el-input {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
}
.material-modal-content .period-date-longterm-wrap .period-longterm-btn.el-button {
  position: absolute !important;
  left: calc(100% + 4px) !important;
  top: 50% !important;
  transform: translateY(-50%) !important;
  margin: 0 !important;
  padding: 0 6px !important;
  height: 22px !important;
  min-height: 22px !important;
  line-height: 20px !important;
  font-size: 12px !important;
  border-radius: 3px !important;
  width: auto !important;
  min-width: 0 !important;
  max-width: none !important;
  box-sizing: border-box !important;
  white-space: nowrap;
  z-index: 3;
}
.material-modal-content .material-modal-footer {
  justify-content: center !important;
}

.material-cell-top-left {
  /* 列表单元格：强制单行 + 省略号（避免“生产厂家”等列换行） */
  white-space: nowrap;
  word-break: normal;
  overflow-wrap: normal;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: left;
  line-height: 22px;
  width: 100%;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

.material-cell-body-left {
  white-space: nowrap;
  word-break: normal;
  overflow-wrap: normal;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: left;
  line-height: 22px;
  width: 100%;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

/* 耗材名称、生产厂家、规格、供应商、医保编码：表头居中，明细靠左 */
.material-page-container .el-table th.material-name-col .cell,
.material-page-container .el-table th.material-factory-col .cell,
.material-page-container .el-table th.material-speci-col .cell,
.material-page-container .el-table th.material-supplier-col .cell,
.material-page-container .el-table th.material-medical-no-col .cell {
  text-align: center !important;
}
.material-page-container .el-table td.material-name-col .cell,
.material-page-container .el-table td.material-factory-col .cell,
.material-page-container .el-table td.material-speci-col .cell,
.material-page-container .el-table td.material-supplier-col .cell,
.material-page-container .el-table td.material-medical-no-col .cell {
  text-align: left !important;
  justify-content: flex-start !important;
}

.material-page-container .el-table th.material-action-col .cell {
  padding-left: 4px !important;
  padding-right: 4px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  box-sizing: border-box;
}

.material-page-container .el-table td.material-action-col .cell {
  padding-left: 4px !important;
  padding-right: 4px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  min-height: 36px;
  box-sizing: border-box;
}

.material-page-container .el-table td.material-action-col {
  vertical-align: middle !important;
}

.material-row-ops {
  display: inline-flex;
  vertical-align: middle;
}

/* 实心蓝 + 文字垂直居中（压过全局 .spd-btn 的 line-height:30 导致偏下） */
.app-container.material-page-container .material-row-ops-btn.spd-btn.spd-btn--secondary.el-button,
.material-row-ops-btn.spd-btn.el-button {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 28px !important;
  min-height: 28px !important;
  padding: 0 10px !important;
  line-height: 1 !important;
  font-size: 13px !important;
  color: #fff !important;
  background: #409eff !important;
  border-color: #409eff !important;
}

.app-container.material-page-container .material-row-ops-btn.spd-btn.spd-btn--secondary.el-button:hover,
.app-container.material-page-container .material-row-ops-btn.spd-btn.spd-btn--secondary.el-button:focus,
.material-row-ops-btn.spd-btn.el-button:hover,
.material-row-ops-btn.spd-btn.el-button:focus {
  color: #fff !important;
  background: #66b1ff !important;
  border-color: #66b1ff !important;
}

.app-container.material-page-container .material-row-ops-btn .el-icon--right {
  margin-left: 4px;
  line-height: 1;
}

/* 下拉挂到 body：必须给实心底+阴影，避免叠在表格上像透明 */
.el-dropdown-menu.material-row-ops-menu {
  background: #fff !important;
  border: 1px solid #e4e7ed !important;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.14) !important;
  padding: 6px 0 !important;
  z-index: 4000 !important;
}

.el-dropdown-menu.material-row-ops-menu .el-dropdown-menu__item {
  background: #fff !important;
  color: #303133 !important;
}

.el-dropdown-menu.material-row-ops-menu .el-dropdown-menu__item:hover,
.el-dropdown-menu.material-row-ops-menu .el-dropdown-menu__item:focus {
  background: #ecf5ff !important;
  color: #409eff !important;
}

.el-dropdown-menu.material-row-ops-menu .el-dropdown-menu__item.material-dropdown-item--danger {
  color: #dc2626 !important;
}

.el-dropdown-menu.material-row-ops-menu .el-dropdown-menu__item.material-dropdown-item--danger:hover,
.el-dropdown-menu.material-row-ops-menu .el-dropdown-menu__item.material-dropdown-item--danger:focus {
  background: #fef2f2 !important;
  color: #b91c1c !important;
}

.material-cell-price-right {
  white-space: nowrap;
  word-break: normal;
  overflow-wrap: normal;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: left;
  line-height: 22px;
  width: 100%;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

.material-top-cell {
  vertical-align: middle !important;
}

.material-price-cell {
  vertical-align: middle !important;
}

/* 兜底：整表单元格垂直居中（避免某些列仍“偏上”） */
.material-page-container .el-table td {
  vertical-align: middle !important;
}

/* 列间距：主表明细统一收紧；其它表格保持原样 */
.material-page-container .el-table:not(.material-main-table) th .cell,
.material-page-container .el-table:not(.material-main-table) td .cell {
  padding-left: 10px !important;
  padding-right: 10px !important;
}
.material-page-container .material-main-table .cell-pad-tight .cell {
  padding-left: 4px !important;
  padding-right: 4px !important;
}

.material-modal-content .el-input__inner,
.material-modal-content .el-textarea__inner {
  font-size: 12px;
  line-height: 1.45;
}

.material-modal-content .el-textarea__inner {
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
}

/* 查看模式：禁用控件仍用白底深字，便于阅读 */
.material-modal-content.material-modal-view .el-input.is-disabled .el-input__inner,
.material-modal-content.material-modal-view .el-textarea.is-disabled .el-textarea__inner,
.material-modal-content.material-modal-view .el-select .el-input.is-disabled .el-input__inner,
.material-modal-content.material-modal-view .el-date-editor.is-disabled .el-input__inner,
.material-modal-content.material-modal-view .el-range-editor.is-disabled,
.material-modal-content.material-modal-view .el-range-editor.is-disabled input {
  background-color: #fff !important;
  border-color: #dcdfe6 !important;
  color: #303133 !important;
  -webkit-text-fill-color: #303133;
  cursor: default;
}

.material-modal-content.material-modal-view .el-input.is-disabled .el-input__inner::placeholder,
.material-modal-content.material-modal-view .el-textarea.is-disabled .el-textarea__inner::placeholder {
  color: #c0c4cc !important;
  -webkit-text-fill-color: #c0c4cc;
}

.material-modal-content.material-modal-view .el-radio.is-disabled .el-radio__label,
.material-modal-content.material-modal-view .el-checkbox.is-disabled .el-checkbox__label {
  color: #303133 !important;
}

.material-modal-content.material-modal-view .el-radio.is-disabled.is-checked .el-radio__inner,
.material-modal-content.material-modal-view .el-checkbox.is-disabled.is-checked .el-checkbox__inner {
  background-color: #2563eb !important;
  border-color: #2563eb !important;
}

.local-modal-content.material-modal-content {
  width: min(1440px, calc(100vw - 80px)) !important;
  min-width: 720px !important;
  max-width: 1440px !important;
  height: calc(100vh - 64px) !important;
  min-height: 0 !important;
  max-height: calc(100vh - 64px) !important;
  border-radius: 8px !important;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.28) !important;
}

/* 标签页固定头部样式 */
.local-modal-content.material-modal-content > .el-tabs {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.local-modal-content.material-modal-content > .el-tabs > .el-tabs__header {
  flex-shrink: 0;
  margin: 0;
  position: sticky;
  top: 0;
  background: #fff;
  z-index: 10;
  padding: 0 16px;
}

.local-modal-content.material-modal-content > .el-tabs > .el-tabs__content {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding-top: 0;
  /* 隐藏滚动条但保持滚动功能 */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE 和 Edge */
}

.local-modal-content.material-modal-content > .el-tabs > .el-tabs__content::-webkit-scrollbar {
  display: none; /* Chrome, Safari, Opera */
}

.local-modal-content.material-modal-content > .el-tabs > .el-tabs__content .el-form {
  padding-top: 0;
}

/* 开关控件容器样式 */
.switch-container {
  background: #fafafa;
  padding: 12px 20px 12px 12px;
  border-radius: 4px;
  border: 1px solid #EBEEF5;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

.switch-container .switch-form-item {
  margin-bottom: 0;
  margin-right: 0;
}

.switch-container .switch-column {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.switch-container .switch-row:not(.switch-row-single) {
  display: flex;
  flex-direction: row;
  gap: 20px;
  align-items: center;
}

.switch-container .switch-row.switch-row-single {
  display: flex;
  flex-direction: row;
}

/* 操作开关单行排列（最多约 10 项，超出横向滚动） */
.switch-container .switch-row-single {
  flex-wrap: nowrap;
  gap: 10px;
  width: auto;
  max-width: 100%;
  align-items: center;
  justify-content: flex-start;
  overflow-x: auto;
  overflow-y: hidden;
  padding-bottom: 2px;
}

.switch-container .switch-row-single .switch-form-item {
  flex: 0 0 auto;
  margin-right: 0 !important;
  margin-bottom: 0 !important;
}

.switch-container .switch-row-single .switch-form-item .el-form-item__content {
  margin-left: 0 !important;
  line-height: 30px;
}

.switch-container .switch-row-single .switch-with-label-left {
  gap: 6px;
  padding: 2px 0;
  min-height: 32px;
}

.switch-container .switch-row-single .switch-with-label-left .switch-label {
  min-width: unset;
  width: auto;
}

.switch-status-reason-row {
  width: 100%;
  margin-top: 8px;
  padding-top: 0;
  border-top: 1px dashed #ebeef5;
}

.switch-status-reason-row .status-reason-form-item {
  width: 100%;
  margin-bottom: 0;
}

/* 弹窗内分区卡片边框（子组件不受本页 scoped 影响，须写非 scoped） */
.material-modal-content .material-detail-card {
  background: #fff;
  border: 1px solid #DCDFE6;
  border-radius: 6px;
  margin-bottom: 6px;
  overflow: hidden;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}

.material-modal-content .material-detail-card__header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: #EFF6FF;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  border-bottom: 1px solid #DCDFE6;
}

.material-modal-content .material-detail-card__header i {
  color: #2563EB;
  font-size: 16px;
}

.material-modal-content .material-detail-card__body {
  padding: 8px 16px 4px;
}

/* 弹窗表单：收紧行间距；校验只保留输入框红框，不占位显示错误文案 */
.material-modal-content .material-form-grid .el-form-item {
  margin-bottom: 6px !important;
}

.material-modal-content .material-form-grid .el-form-item__error {
  display: none !important;
}

.material-modal-content .material-six-col-grid .el-form-item {
  margin-bottom: 6px !important;
}

/* HIS/HRP/阳光平台卡片：与详情卡片规范统一 */
.material-modal-content .his-compare-container,
.material-modal-content .hrp-compare-container,
.material-modal-content .sunshine-platform-container {
  background: #fff;
  border: 1px solid #DCDFE6;
  margin-top: 0;
}

.material-modal-content .his-compare-header,
.material-modal-content .hrp-compare-header,
.material-modal-content .sunshine-platform-header {
  padding: 10px 16px;
  background: #EFF6FF;
  border-bottom: 1px solid #E5E6EB;
}

.his-compare-content,
.hrp-compare-content,
.sunshine-platform-content {
  padding: 12px 16px 8px;
}

.his-compare-title,
.hrp-compare-title,
.sunshine-platform-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

/* 兼容旧选择器（非弹窗场景） */
.his-compare-container {
  background: #fafafa;
  border-radius: 4px;
  border: 1px solid #EBEEF5;
  margin-top: 8px;
}

.his-compare-header {
  padding: 12px 20px;
  border-bottom: 1px solid #EBEEF5;
  background: #f5f7fa;
}

.his-compare-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.his-compare-content {
  padding: 12px 16px 8px;
}

/* HRP对照框样式 */
.hrp-compare-container {
  background: #fafafa;
  border-radius: 4px;
  border: 1px solid #EBEEF5;
  margin-top: 8px;
}

.hrp-compare-header {
  padding: 12px 20px;
  border-bottom: 1px solid #EBEEF5;
  background: #f5f7fa;
}

.hrp-compare-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.hrp-compare-content {
  padding: 12px 16px 8px;
}

/* 阳光平台信息框样式 */
.sunshine-platform-container {
  background: #fafafa;
  border-radius: 4px;
  border: 1px solid #EBEEF5;
  margin-top: 8px;
}

.sunshine-platform-header {
  padding: 12px 20px;
  border-bottom: 1px solid #EBEEF5;
  background: #f5f7fa;
}

.sunshine-platform-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.sunshine-platform-content {
  padding: 12px 16px 8px;
}

/* 使用状态开关样式：启用文字在左边 */
.switch-with-label-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.switch-with-label-left .switch-label {
  font-size: 14px;
  color: #909399;
  min-width: 40px;
  white-space: nowrap;
}

.switch-with-label-left .switch-label.active {
  color: #2563eb;
  font-weight: 500;
}

.switch-with-label-left .switch-required-mark {
  color: #ef4444;
  margin-right: 2px;
}

/* 业务开关：直接放在卡片内；标签贴近开关；项间竖线间隔 */
.material-modal-content .material-switch-body {
  padding-top: 8px;
  padding-bottom: 6px;
}

.material-modal-content .switch-row-flat {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: flex-start;
  gap: 0;
  width: 100%;
  max-width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  padding-bottom: 2px;
}

.material-modal-content .switch-row-flat .switch-form-item {
  flex: 0 0 auto;
  margin: 0 !important;
}

.material-modal-content .switch-row-flat .switch-form-item .el-form-item__content {
  margin-left: 0 !important;
  line-height: 24px;
}

.material-modal-content .switch-row-flat .switch-with-label-left {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 0;
  min-height: 24px;
}

.material-modal-content .switch-row-flat .switch-with-label-left .switch-label {
  min-width: unset;
  margin-right: 0;
  line-height: 24px;
  font-size: 13px;
}

.material-modal-content .switch-row-flat .switch-sep {
  flex: 0 0 auto;
  display: inline-block;
  width: 1px;
  height: 14px;
  margin: 0 8px;
  background: #DCDFE6;
  color: transparent;
  overflow: hidden;
  vertical-align: middle;
}

/*
 * 方形开关：滑块只用 left 定位（0 ↔ 50%），关掉 transition，避免与 Element 默认动画打架闪烁
 */
.material-modal-content .material-switch-body .el-switch,
.material-modal-content .switch-container--square .el-switch {
  line-height: 24px;
  height: 24px;
}
.material-modal-content .material-switch-body .el-switch__core,
.material-modal-content .switch-container--square .el-switch__core {
  width: 48px !important;
  height: 24px !important;
  border: 1px solid #C0C4CC !important;
  border-radius: 2px !important;
  background-color: #fff !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
  transition: none !important;
}
.material-modal-content .material-switch-body .el-switch__core::after,
.material-modal-content .switch-container--square .el-switch__core::after {
  width: 50% !important;
  height: 100% !important;
  top: 0 !important;
  left: 0 !important;
  right: auto !important;
  margin: 0 !important;
  border-radius: 0 !important;
  background-color: #C0C4CC !important;
  box-shadow: none !important;
  transition: none !important;
}
.material-modal-content .material-switch-body .el-switch.is-checked .el-switch__core,
.material-modal-content .switch-container--square .el-switch.is-checked .el-switch__core {
  border-color: #2563eb !important;
  background-color: #2563eb !important;
}
.material-modal-content .material-switch-body .el-switch.is-checked .el-switch__core::after,
.material-modal-content .switch-container--square .el-switch.is-checked .el-switch__core::after {
  left: 50% !important;
  right: auto !important;
  margin-left: 0 !important;
  background-color: #fff !important;
}
.material-modal-content .material-switch-body .switch-form-item-is-use .switch-label,
.material-modal-content .switch-container--square .switch-form-item-is-use .switch-label {
  min-width: unset;
  font-size: 13px;
}

/*
 * 业务开关整行：对齐 Ant Design Switch（圆角胶囊 + 圆形滑块）
 */
.material-modal-content .material-switch-body .el-switch.material-antd-switch {
  height: 22px !important;
  line-height: 22px !important;
  font-size: 0;
}
.material-modal-content .material-switch-body .el-switch.material-antd-switch .el-switch__core {
  width: 44px !important;
  height: 22px !important;
  border: none !important;
  border-radius: 100px !important;
  background-color: rgba(0, 0, 0, 0.25) !important;
  overflow: visible !important;
  box-sizing: border-box !important;
  transition: background-color 0.2s ease !important;
}
.material-modal-content .material-switch-body .el-switch.material-antd-switch .el-switch__core::after {
  width: 18px !important;
  height: 18px !important;
  top: 2px !important;
  left: 2px !important;
  right: auto !important;
  margin: 0 !important;
  border-radius: 50% !important;
  background-color: #fff !important;
  box-shadow: 0 2px 4px 0 rgba(0, 35, 11, 0.2) !important;
  transition: left 0.2s ease !important;
}
.material-modal-content .material-switch-body .el-switch.material-antd-switch.is-checked .el-switch__core {
  border: none !important;
  background-color: #1677ff !important;
}
.material-modal-content .material-switch-body .el-switch.material-antd-switch.is-checked .el-switch__core::after {
  left: 24px !important;
  margin-left: 0 !important;
  background-color: #fff !important;
}

/* 表格滚动条样式 - 固定加粗，不随 hover 变粗 */
.material-page-container .material-main-table .el-table__body-wrapper {
  z-index: 2;
}

.el-table__body-wrapper::-webkit-scrollbar,
.el-table__fixed-body-wrapper::-webkit-scrollbar,
.el-table__fixed-right::-webkit-scrollbar,
.el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}

.el-table__body-wrapper::-webkit-scrollbar:vertical,
.el-table__fixed-body-wrapper::-webkit-scrollbar:vertical,
.el-table__fixed-right::-webkit-scrollbar:vertical,
.el-table__fixed::-webkit-scrollbar:vertical {
  width: 8px !important;
}

.el-table__body-wrapper::-webkit-scrollbar:horizontal,
.el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
.el-table__fixed-right::-webkit-scrollbar:horizontal,
.el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

.el-table__body-wrapper::-webkit-scrollbar-track,
.el-table__fixed-body-wrapper::-webkit-scrollbar-track,
.el-table__fixed-right::-webkit-scrollbar-track,
.el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

.el-table__body-wrapper::-webkit-scrollbar-thumb,
.el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
.el-table__fixed-right::-webkit-scrollbar-thumb,
.el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  min-width: 2px !important;
  min-height: 4px !important;
  background-clip: padding-box;
  border: 2px solid transparent;
}

.el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
.el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
.el-table__fixed-right::-webkit-scrollbar-thumb:hover,
.el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
}

/* 针对Element UI表格的滚动条组件 */
.el-table .el-scrollbar__bar.is-vertical,
.el-table__fixed .el-scrollbar__bar.is-vertical,
.el-table__fixed-right .el-scrollbar__bar.is-vertical {
  width: 6px !important;
}

.el-table .el-scrollbar__bar.is-horizontal,
.el-table__fixed .el-scrollbar__bar.is-horizontal,
.el-table__fixed-right .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
}

.el-table .el-scrollbar__thumb,
.el-table__fixed .el-scrollbar__thumb,
.el-table__fixed-right .el-scrollbar__thumb {
  min-width: 2px !important;
  min-height: 4px !important;
  /* 通过设置固定尺寸来减小滚动条滑块长度 */
  width: 2px !important;
  height: 4px !important;
  max-width: 2px !important;
  max-height: 4px !important;
}

/* 确保滚动条在固定列上方显示 */
.el-table__body-wrapper .el-scrollbar__bar {
  z-index: 13 !important;
  position: relative;
}

.el-table__fixed-right .el-scrollbar__bar {
  z-index: 13 !important;
  position: relative;
}

/* 表格线条：主表更淡；其它表保持原细线 */
.material-page-container .el-table {
  border: 1px solid #EBEEF5 !important;
}

.material-page-container .el-table th {
  border-right: 1px solid #EBEEF5 !important;
  border-bottom: 1px solid #EBEEF5 !important;
}

.material-page-container .el-table th:first-child {
  border-left: 1px solid #EBEEF5 !important;
}

.material-page-container .el-table td {
  border-right: 1px solid #EBEEF5 !important;
  border-bottom: 1px solid #EBEEF5 !important;
  padding: 8px 0 !important;
}

.material-page-container .el-table td:first-child {
  border-left: 1px solid #EBEEF5 !important;
}

.material-page-container .material-main-table.el-table,
.material-page-container .material-main-table {
  border-color: #e8ecf1 !important;
}

.material-page-container .material-main-table th {
  border-right-color: #eef2f7 !important;
  border-bottom-color: #e2e8f0 !important;
  padding: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
}

.material-page-container .material-main-table td {
  border-right-color: #f1f5f9 !important;
  border-bottom-color: #f1f5f9 !important;
  height: 42px !important;
  padding: 0 !important;
  box-sizing: border-box !important;
  overflow: hidden !important;
  vertical-align: middle !important;
}

/* 表头居中；有无升/降序时文字同一水平线（图标保持 Element 原尺寸） */
.material-page-container .material-main-table th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  text-align: center !important;
  height: 42px !important;
  line-height: 20px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
}

/* 明细统一 flex 垂直居中；文字行高用 22px，避免有/无内层包装的列上下错位 */
.material-page-container .material-main-table td .cell {
  display: flex !important;
  align-items: center !important;
  text-align: left !important;
  justify-content: flex-start !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  min-height: 42px !important;
  max-height: 42px !important;
  line-height: 22px !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  word-break: keep-all !important;
  box-sizing: border-box !important;
}

.material-page-container .material-main-table td .cell > *,
.material-page-container .material-main-table .material-cell-body-left,
.material-page-container .material-main-table .material-cell-price-right {
  display: flex !important;
  align-items: center !important;
  line-height: 22px !important;
  height: auto !important;
  min-height: 0 !important;
  max-height: none !important;
  margin: 0 !important;
  box-sizing: border-box !important;
}

/* 勾选列 + 序号/启用/计费/单位/高值/集采/跟台：明细居中 */
.material-page-container .material-main-table th.el-table-column--selection .cell,
.material-page-container .material-main-table td.el-table-column--selection .cell,
.material-page-container .material-main-table td.material-col-center .cell {
  text-align: center !important;
  justify-content: center !important;
}

.material-page-container .material-main-table td.material-col-center .cell > * {
  justify-content: center !important;
  text-align: center !important;
  margin-left: auto;
  margin-right: auto;
}

.material-page-container .material-main-table td.material-action-col .cell {
  min-height: 42px !important;
  height: 42px !important;
  line-height: 22px !important;
}

.material-page-container .el-table::before,
.material-page-container .el-table::after {
  display: none !important;
  content: none !important;
  height: 0 !important;
  width: 0 !important;
  background: transparent !important;
}
/* 主表明细框底：去掉滚动条与翻页之间的分隔线 */
.material-page-container .material-main-table::before,
.material-page-container .material-main-table::after {
  display: none !important;
  content: none !important;
  height: 0 !important;
  width: 0 !important;
}

/* 仅主明细表：大分页滚动性能（不影响弹窗等其它表格） */
.material-page-container .material-main-table .el-table__body-wrapper {
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

.material-page-container .material-main-table--heavy .el-table__body-wrapper {
  /* 独立合成层，减少滚动时整表重绘 */
  transform: translateZ(0);
  backface-visibility: hidden;
}

.material-page-container .material-main-table--heavy .el-table__body td,
.material-page-container .material-main-table--heavy .el-table__body td .cell {
  /* 大列表减少 hover/重绘成本 */
  transition: none !important;
}

/* 勾选列 sticky（单表）：视觉钉左，横滑时仍可选 */
.material-page-container .material-main-table th.material-select-col,
.material-page-container .material-main-table td.material-select-col,
.material-page-container .material-main-table th.el-table-column--selection,
.material-page-container .material-main-table td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
  z-index: 3;
  box-sizing: border-box !important;
  border-right: 1px solid #e2e8f0;
}
/* 序号列 sticky：紧挨勾选列，横滑固定 */
.material-page-container .material-main-table th.material-index-col,
.material-page-container .material-main-table td.material-index-col {
  position: sticky !important;
  left: 55px !important;
  z-index: 3;
  box-sizing: border-box !important;
  border-right: 1px solid #e2e8f0;
}
/* 未选中/未悬停才钉白底；选中后由下方 material-row-selected 整行盖住 */
.material-page-container .material-main-table .el-table__body tr:not(.material-row-selected):not(:hover) > td.material-select-col,
.material-page-container .material-main-table .el-table__body tr:not(.material-row-selected):not(:hover) > td.el-table-column--selection,
.material-page-container .material-main-table .el-table__body tr:not(.material-row-selected):not(:hover) > td.material-index-col {
  background-color: #fff !important;
}
.material-page-container .material-main-table th.material-select-col,
.material-page-container .material-main-table th.el-table-column--selection,
.material-page-container .material-main-table th.material-index-col {
  z-index: 4;
  background-color: #f1f5f9 !important;
  border-right: 1px solid #e2e8f0;
}
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped:not(.material-row-selected):not(:hover) > td.material-select-col,
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped:not(.material-row-selected):not(:hover) > td.el-table-column--selection,
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped:not(.material-row-selected):not(:hover) > td.material-index-col,
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped:not(.material-row-selected):not(:hover) > td.material-select-col .cell,
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped:not(.material-row-selected):not(:hover) > td.el-table-column--selection .cell,
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped:not(.material-row-selected):not(:hover) > td.material-index-col .cell {
  background-color: #fafafa !important;
}
.material-page-container .material-main-table td.material-select-col .cell,
.material-page-container .material-main-table td.el-table-column--selection .cell,
.material-page-container .material-main-table td.material-index-col .cell,
.material-page-container .material-main-table th.material-select-col .cell,
.material-page-container .material-main-table th.el-table-column--selection .cell,
.material-page-container .material-main-table th.material-index-col .cell {
  background-color: transparent !important;
}

/* 操作列 sticky（单表）：视觉钉右；原生 tr:hover 整行同时变蓝 */
.material-page-container .material-main-table.el-table {
  position: relative;
}
/* 表头 gutter 盖住纵向滚动条上方，与表头同色 */
.material-page-container .material-main-table .el-table__header th.gutter {
  position: sticky !important;
  right: 0 !important;
  z-index: 5;
  background-color: #f1f5f9 !important;
  border-bottom-color: #e2e8f0 !important;
}
.material-page-container .material-main-table th.material-action-col,
.material-page-container .material-main-table td.material-action-col {
  position: sticky !important;
  z-index: 3;
  box-sizing: border-box !important;
}
.material-page-container .material-main-table td.material-action-col {
  right: 0 !important;
  border-left: 1px solid #e2e8f0;
}
.material-page-container .material-main-table .el-table__body tr:not(.material-row-selected):not(:hover) > td.material-action-col {
  background-color: #fff !important;
}
.material-page-container .material-main-table th.material-action-col {
  right: var(--material-v-scrollbar, 0px) !important;
  z-index: 4;
  background-color: #f1f5f9 !important;
  border-left: 1px solid #e2e8f0;
}
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped:not(.material-row-selected):not(:hover) > td.material-action-col,
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped:not(.material-row-selected):not(:hover) > td.material-action-col .cell {
  background-color: #fafafa !important;
}
.material-page-container .material-main-table td.material-action-col .cell,
.material-page-container .material-main-table th.material-action-col .cell {
  background-color: transparent !important;
  overflow: hidden !important;
}
.material-page-container .material-main-table .el-table__body tr > td,
.material-page-container .material-main-table .el-table__body tr > td .cell {
  transition: none !important;
}

/* 整行悬停（含 sticky 勾选列 / 序号列 / 操作列）立刻同色 */
.material-page-container .material-main-table .el-table__body tr:hover > td,
.material-page-container .material-main-table .el-table__body tr:hover > td .cell,
.material-page-container .material-main-table .el-table__body tr:hover > td.material-select-col,
.material-page-container .material-main-table .el-table__body tr:hover > td.el-table-column--selection,
.material-page-container .material-main-table .el-table__body tr:hover > td.material-index-col,
.material-page-container .material-main-table .el-table__body tr:hover > td.material-select-col .cell,
.material-page-container .material-main-table .el-table__body tr:hover > td.el-table-column--selection .cell,
.material-page-container .material-main-table .el-table__body tr:hover > td.material-index-col .cell,
.material-page-container .material-main-table .el-table__body tr:hover > td.material-action-col,
.material-page-container .material-main-table .el-table__body tr:hover > td.material-action-col .cell {
  background-color: #D6EBFF !important;
}

/* 勾选选中行常驻变色（含 sticky 勾选列/序号列/操作列）；无需悬停也整行盖住 */
.material-page-container .material-main-table .el-table__body tr.material-row-selected > td,
.material-page-container .material-main-table .el-table__body tr.material-row-selected > td .cell,
.material-page-container .material-main-table .el-table__body tr.material-row-selected > td.material-select-col,
.material-page-container .material-main-table .el-table__body tr.material-row-selected > td.el-table-column--selection,
.material-page-container .material-main-table .el-table__body tr.material-row-selected > td.material-index-col,
.material-page-container .material-main-table .el-table__body tr.material-row-selected > td.material-action-col,
.material-page-container .material-main-table .el-table__body tr.material-row-selected > td.material-select-col .cell,
.material-page-container .material-main-table .el-table__body tr.material-row-selected > td.el-table-column--selection .cell,
.material-page-container .material-main-table .el-table__body tr.material-row-selected > td.material-index-col .cell,
.material-page-container .material-main-table .el-table__body tr.material-row-selected > td.material-action-col .cell,
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped.material-row-selected > td.material-select-col,
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped.material-row-selected > td.el-table-column--selection,
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped.material-row-selected > td.material-index-col,
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped.material-row-selected > td.material-action-col,
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped.material-row-selected > td.material-select-col .cell,
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped.material-row-selected > td.el-table-column--selection .cell,
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped.material-row-selected > td.material-index-col .cell,
.material-page-container .material-main-table .el-table__body tr.el-table__row--striped.material-row-selected > td.material-action-col .cell {
  background-color: #B8DAFF !important;
}
.material-page-container .material-main-table .el-table__body tr.material-row-selected:hover > td,
.material-page-container .material-main-table .el-table__body tr.material-row-selected:hover > td .cell,
.material-page-container .material-main-table .el-table__body tr.material-row-selected:hover > td.material-select-col,
.material-page-container .material-main-table .el-table__body tr.material-row-selected:hover > td.el-table-column--selection,
.material-page-container .material-main-table .el-table__body tr.material-row-selected:hover > td.material-index-col,
.material-page-container .material-main-table .el-table__body tr.material-row-selected:hover > td.material-action-col,
.material-page-container .material-main-table .el-table__body tr.material-row-selected:hover > td.material-select-col .cell,
.material-page-container .material-main-table .el-table__body tr.material-row-selected:hover > td.el-table-column--selection .cell,
.material-page-container .material-main-table .el-table__body tr.material-row-selected:hover > td.material-index-col .cell,
.material-page-container .material-main-table .el-table__body tr.material-row-selected:hover > td.material-action-col .cell {
  background-color: #A0CBFF !important;
}

/* 列表主表表头：冷静灰蓝；高度按含排序图标对齐 */
.material-page-container .material-main-table .el-table__header-wrapper th,
.material-page-container .material-main-table .el-table__header-wrapper th.el-table__cell,
.material-page-container .material-main-table .el-table__fixed-header-wrapper th,
.material-page-container .material-main-table .el-table__fixed-header-wrapper th.el-table__cell,
.material-page-container .material-main-table .el-table__fixed-right-header-wrapper th,
.material-page-container .material-main-table .el-table__fixed-right-header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  letter-spacing: 0.02em;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
}

.material-page-container .material-main-table .el-table__header-wrapper th:first-child,
.material-page-container .material-main-table .el-table__fixed-header-wrapper th:first-child {
  border-left-color: #e2e8f0 !important;
}

.material-page-container .material-main-table .el-table__header-wrapper th .cell,
.material-page-container .material-main-table .el-table__fixed-header-wrapper th .cell,
.material-page-container .material-main-table .el-table__fixed-right-header-wrapper th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  height: 42px !important;
  line-height: 20px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
}

/* 排序图标恢复 Element 默认尺寸与位置，仅保留配色；靠 flex 与无排序标题齐平 */
.material-page-container .material-main-table .caret-wrapper {
  height: 34px !important;
  width: 24px !important;
  flex-shrink: 0;
  vertical-align: middle !important;
}
.material-page-container .material-main-table .sort-caret {
  left: 7px !important;
}
.material-page-container .material-main-table .sort-caret.ascending {
  border-bottom-color: rgba(48, 49, 51, 0.35);
  top: 5px !important;
}
.material-page-container .material-main-table .sort-caret.descending {
  border-top-color: rgba(48, 49, 51, 0.35);
  bottom: 7px !important;
}
.material-page-container .material-main-table .ascending .sort-caret.ascending {
  border-bottom-color: #2563EB;
}
.material-page-container .material-main-table .descending .sort-caret.descending {
  border-top-color: #2563EB;
}

/* 其它表格表头保持原样式 */
.material-page-container .el-table:not(.material-main-table) th {
  font-size: 15px !important;
  font-weight: 600 !important;
}

.material-page-container .el-table:not(.material-main-table) th .cell {
  font-size: 15px !important;
  font-weight: 600 !important;
}

/* 启用停用记录、变更记录 Tab 内容 */
.log-tab-content {
  padding: 12px 0;
  min-height: 200px;
}
.empty-log-tip {
  text-align: center;
  color: #909399;
  padding: 24px 0;
  font-size: 14px;
}
.status-reason-form-item {
  margin-left: 10px;
}

/* 变更记录 Tab：左侧时间轴 + 右侧变更明细 */
.change-log-with-timeline .el-row { margin: 0; }
.timeline-panel,
.change-log-panel {
  padding: 12px;
  background: #fafafa;
  border-radius: 4px;
  min-height: 320px;
}
.timeline-title {
  font-weight: 600;
  margin-bottom: 12px;
  font-size: 14px;
  color: #303133;
}
.timeline-item-title { font-weight: 500; color: #303133; margin-bottom: 4px; }
.timeline-item-meta { font-size: 12px; color: #909399; margin-bottom: 2px; }
.timeline-item-desc { font-size: 12px; color: #606266; line-height: 1.4; word-break: break-all; }
.el-timeline { padding-left: 8px; }

/* 列表「启用/计费」等：状态胶囊，替代实心蓝灰色块 */
.material-yn-btn {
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
.material-yn-btn--yes {
  color: #1d4ed8;
  background-color: #eff6ff;
  border-color: #bfdbfe;
}
.material-yn-btn--no {
  color: #64748b;
  background-color: #f8fafc;
  border-color: #e2e8f0;
}
</style>

<style>
/* 本页质感：浅底 + 工具栏分组 + 主表卡片化（仅 material-page-container） */
.app-container.material-page-container {
  position: relative;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, #f4f6f9 0%, #eef1f6 100%);
  /* 文档流铺满 app-main 内容区；与 fixed-header 下 padding-top:84 配套 */
  min-height: calc(100vh - 84px);
  height: calc(100vh - 84px);
  max-height: calc(100vh - 84px);
  overflow: hidden;
  box-sizing: border-box;
  padding-top: 8px !important;
  /* 与顶部一致，避免翻页视觉上「下面空隙更大」 */
  padding-bottom: 8px !important;
}

.app-container.material-page-container .query-container {
  flex: 0 0 auto;
  margin-top: 0;
  margin-bottom: 4px;
}

/* 上方可换行：供应商 + 更多检索字段紧挨排列；启用行始终最底 */
.app-container.material-page-container .material-query-top-fields {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
  margin-bottom: 8px;
  box-sizing: border-box;
}

.app-container.material-page-container .material-query-top-fields .material-query-supplier,
.app-container.material-page-container .material-query-top-fields .more-search-dynamic-field {
  flex: 0 0 auto;
}

.app-container.material-page-container .material-query-top-fields .material-query-supplier .more-search-select-wrap {
  width: 190px;
}

.app-container.material-page-container .material-fixed-query-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
  margin-bottom: 0;
  box-sizing: border-box;
}

.app-container.material-page-container .material-query-bottom-row .more-search-field--date .query-date-picker.el-date-editor,
.app-container.material-page-container .material-query-bottom-row .more-search-field--date .query-date-picker.el-input {
  /* yyyy-MM-dd + 日历图标，刚好显示全 */
  width: 148px !important;
}

.app-container.material-page-container .material-code-link {
  cursor: pointer;
  color: #409eff;
}

.app-container.material-page-container .material-code-link:hover {
  text-decoration: underline;
}

.app-container.material-page-container .material-more-search-bar--hidden {
  display: none !important;
  height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
}

.app-container.material-page-container .material-fixed-query-row .material-fixed-query-actions {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

.app-container.material-page-container .material-toolbar-row {
  flex: 0 0 auto;
  margin-bottom: 4px !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
}

.app-container.material-page-container .material-table-panel {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #fff;
  border: 1px solid #e8ecf1;
  border-radius: 10px;
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05);
}

.app-container.material-page-container .material-toolbar-row .el-button {
  margin-left: 0 !important;
}

.app-container.material-page-container .query-actions {
  margin-left: 4px !important;
}

.app-container.material-page-container .query-actions .el-button + .el-button {
  margin-left: 8px !important;
}

.app-container.material-page-container .material-his-sync,
.app-container.material-page-container .material-his-sync .msun-his-sync-inline {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}

.app-container.material-page-container .material-his-sync .el-button {
  height: 32px;
  min-height: 32px;
  padding: 0 14px;
  font-size: 13px;
  border-radius: 6px;
  font-weight: 400;
  box-shadow: none !important;
  background: #fff !important;
  border: 1px solid #cbd5e1 !important;
  color: #334155 !important;
}

.app-container.material-page-container .material-his-sync .el-button:hover,
.app-container.material-page-container .material-his-sync .el-button:focus {
  background: #f8fafc !important;
  border-color: #94a3b8 !important;
  color: #0f172a !important;
}

.app-container.material-page-container .material-toolbar-row .top-right-btn {
  margin-left: 0;
}

.app-container.material-page-container .material-more-ops {
  display: inline-flex;
  vertical-align: middle;
}

.app-container.material-page-container .material-more-ops .el-button {
  margin-left: 0;
}

html body .app-container.material-page-container .material-pagination-wrap {
  flex: 0 0 auto !important;
  /* 仅整行翻页上移 22px，不改表格高度 */
  margin: -22px 0 0 0 !important;
  padding: 8px 14px !important;
  position: relative !important;
  top: auto !important;
  line-height: 1 !important;
  box-sizing: border-box !important;
  background: #fff !important;
  border: none !important;
  border-top: none !important;
  border-radius: 0 0 10px 10px;
  display: flex !important;
  justify-content: flex-end;
  align-items: center;
  z-index: 3 !important;
}

html body .app-container.material-page-container .material-main-table::before,
html body .app-container.material-page-container .material-main-table::after {
  display: none !important;
  content: none !important;
  height: 0 !important;
  border: none !important;
}

/* wrap 已负责 8px 上下留白，内层必须为 0，避免与 ruoyi 的 8px 叠加 */
html body .app-container.material-page-container .material-pagination-wrap .pagination-container {
  position: relative !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  display: block !important;
  overflow: visible !important;
  box-sizing: border-box !important;
  transform: none !important;
}

html body .app-container.material-page-container .material-pagination-wrap .pagination-container .el-pagination {
  position: static !important;
  float: none !important;
  right: auto !important;
  top: auto !important;
  bottom: auto !important;
  left: auto !important;
  margin: 0 !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  vertical-align: middle !important;
}

.app-container.material-page-container .material-main-table {
  flex: 0 0 auto;
  background: #fff;
  border-radius: 10px 10px 0 0;
  overflow: hidden;
  box-shadow: none;
  border: none;
  border-bottom: none;
}

/* 防止表体底边再画出一条线 */
.app-container.material-page-container .material-main-table .el-table__body-wrapper,
.app-container.material-page-container .material-main-table .el-table__fixed-body-wrapper {
  border-bottom: none !important;
}

.app-container.material-page-container .form-fields-container .el-input__inner:hover,
.app-container.material-page-container .form-fields-container .el-range-editor.el-input__inner:hover {
  border-color: #cbd5e1;
}

.app-container.material-page-container .form-fields-container .el-input__inner:focus,
.app-container.material-page-container .form-fields-container .el-range-editor.is-active {
  border-color: #93c5fd !important;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.12);
}

/* 更多检索：collapse-tags 的「+ N」必须留在下拉框内，勿溢出到「保存查询条件」 */
.app-container.material-page-container .toolbar-more-search .el-select--multiple .el-select__tags > span {
  display: inline-flex !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  flex: 1 1 auto !important;
  min-width: 0 !important;
  max-width: 100% !important;
  overflow: hidden !important;
}
.app-container.material-page-container .toolbar-more-search .el-select--multiple .el-tag {
  max-width: 70px !important;
  margin: 0 0 0 4px !important;
  flex-shrink: 1 !important;
  min-width: 0 !important;
}
.app-container.material-page-container .toolbar-more-search .el-select--multiple .el-select__tags > span > .el-tag:last-child {
  max-width: none !important;
  flex-shrink: 0 !important;
  overflow: visible !important;
}
</style>

